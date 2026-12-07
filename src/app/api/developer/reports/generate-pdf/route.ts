import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/app/actions/api-key-actions";
import { rateLimiter } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: "Missing or invalid Bearer authentication header." },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";

    const authCheck = await validateApiKey(token, "read", ip);
    if (!authCheck.valid || !authCheck.workspaceId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: authCheck.error || "Invalid token" },
        { status: 401 }
      );
    }

    const limitResponse = rateLimiter(token);
    if (limitResponse) return limitResponse;

    const workspaceId = authCheck.workspaceId;
    const userId = authCheck.userId || "api-client";

    let body: { type?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const reportType = body.type === "sprint" || body.type === "meeting" ? body.type : "contribution";
    let snapshotId = "";

    const [tasks, members, meetings] = await Promise.all([
      prisma.task.findMany({ where: { workspaceId } }),
      prisma.workspaceMember.findMany({ where: { workspaceId } }),
      prisma.meeting.findMany({ where: { workspaceId }, include: { participants: true } }),
    ]);

    if (reportType === "sprint") {
      const completedTasks = tasks.filter((t) => t.status === "completed").length;
      const overdueTasks = tasks.filter(
        (t) => t.status !== "completed" && t.dueDate && new Date(t.dueDate) < new Date()
      ).length;
      const completedPct = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;
      const productivityScore = Math.max(0, Math.min(100, Math.round(completedPct - overdueTasks * 5)));

      const sprintSnap = await prisma.sprintReport.create({
        data: {
          workspaceId,
          sprintName: "Active Sprint",
          completedTasks,
          overdueTasks,
          productivityScore,
        },
      });
      snapshotId = sprintSnap.id;
    } else if (reportType === "meeting") {
      let totalInvited = 0;
      let totalAttended = 0;
      meetings.forEach((m) => {
        m.participants.forEach((p) => {
          totalInvited++;
          if (p.attendanceStatus === "attended" || p.attendanceStatus === "accepted") {
            totalAttended++;
          }
        });
      });
      const attendanceRate = totalInvited > 0 ? Math.round((totalAttended / totalInvited) * 100) : 100;
      const completedActionItems = tasks.filter((t) => t.status === "completed").length;

      const meetSnap = await prisma.meetingReport.create({
        data: {
          workspaceId,
          attendanceRate,
          actionItemsCompleted: completedActionItems,
        },
      });
      snapshotId = meetSnap.id;
    } else {
      const summary = await prisma.contributionSummary.findUnique({
        where: { workspaceId_userId: { workspaceId, userId } },
      });
      const completedTasks = tasks.filter((t) => t.assigneeId === userId && t.status === "completed").length;
      const totalCompleted = tasks.filter((t) => t.status === "completed").length || 1;
      const idealShare = 100 / (members.length || 1);
      const userShare = (completedTasks / totalCompleted) * 100;
      const fairnessScore = Math.max(0, Math.min(100, Math.round(100 - Math.abs(userShare - idealShare))));

      const contrSnap = await prisma.contributionReport.create({
        data: {
          workspaceId,
          userId,
          commits: summary?.commits || 0,
          pullRequests: summary?.pullRequests || 0,
          tasksCompleted: completedTasks,
          meetingParticipation: summary ? Math.min(100, Math.round(summary.meetingsAttended * 12.5)) : 0,
          contributionScore: summary?.contributionScore || completedTasks * 8,
          fairnessScore,
        },
      });
      snapshotId = contrSnap.id;
    }

    const report = await prisma.report.create({
      data: {
        workspaceId,
        type: reportType,
        generatedBy: userId,
        reportUrl: "",
      },
    });

    const reportUrl = `/api/reports/pdf?reportId=${report.id}&snapshotId=${snapshotId}`;

    const updated = await prisma.report.update({
      where: { id: report.id },
      data: { reportUrl },
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://contri-track.vercel.app";

    return NextResponse.json({
      success: true,
      reportId: updated.id,
      snapshotId,
      reportType: updated.type,
      workspaceId: updated.workspaceId,
      createdAt: updated.createdAt,
      downloadUrl: `${appUrl}${reportUrl}`,
      directPdfEndpoint: reportUrl,
    });
  } catch (error: unknown) {
    console.error("Developer Generate PDF error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error", message: (error as Error).message },
      { status: 500 }
    );
  }
}
