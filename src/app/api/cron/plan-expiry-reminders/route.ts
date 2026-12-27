import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getPlanGraceEnd } from "@/lib/workspace-plans";
import { sendPlanExpiryReminder, type PlanExpiryReminderKind } from "@/lib/email";
import { processUpcomingReminders } from "@/lib/reminder-worker";

export const dynamic = "force-dynamic";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const provided = authHeader.slice(7);
  const a = Buffer.from(provided);
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

async function handlePlanExpiryReminders(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();
    const today = startOfUtcDay(now);

    // Each bucket is one UTC calendar day wide; with a daily cron each
    // workspace is emailed exactly once per lifecycle stage.
    const buckets: Array<{
      kind: PlanExpiryReminderKind;
      from: Date;
      to: Date;
      field: "endsAt" | "graceEnd";
    }> = [
      // 7 days until expiry
      { kind: "7d", from: new Date(today.getTime() + 7 * DAY_MS), to: new Date(today.getTime() + 8 * DAY_MS), field: "endsAt" },
      // 1 day until expiry
      { kind: "1d", from: new Date(today.getTime() + 1 * DAY_MS), to: new Date(today.getTime() + 2 * DAY_MS), field: "endsAt" },
      // Expired within the last day (grace just started): endsAt was yesterday
      { kind: "expired", from: new Date(today.getTime() - 1 * DAY_MS), to: today, field: "endsAt" },
      // Last grace day: grace ends tomorrow => endsAt was 6 days ago
      { kind: "grace_last", from: new Date(today.getTime() - 6 * DAY_MS), to: new Date(today.getTime() - 5 * DAY_MS), field: "endsAt" },
    ];

    const counts: Record<PlanExpiryReminderKind, number> = { "7d": 0, "1d": 0, expired: 0, grace_last: 0 };
    let checked = 0;

    for (const bucket of buckets) {
      const workspaces = await prisma.workspace.findMany({
        where: {
          plan: { not: "FREE" },
          planPeriodEndsAt: { gte: bucket.from, lt: bucket.to },
        },
        select: { id: true, name: true, plan: true, planPeriodEndsAt: true },
      });

      for (const workspace of workspaces) {
        if (!workspace.planPeriodEndsAt) continue;
        checked += 1;

        const owners = await prisma.workspaceMember.findMany({
          where: { workspaceId: workspace.id, role: "Owner" },
          select: { userId: true },
        });

        for (const owner of owners) {
          const user = await prisma.user.findUnique({ where: { id: owner.userId }, select: { email: true } });
          if (!user?.email) continue;

          const res = await sendPlanExpiryReminder({
            toEmail: user.email,
            workspaceName: workspace.name,
            planType: workspace.plan,
            periodEnd: workspace.planPeriodEndsAt,
            graceEnd: getPlanGraceEnd(workspace.planPeriodEndsAt),
            kind: bucket.kind,
          });
          if (res.success) counts[bucket.kind] += 1;
        }
      }
    }

    // Backstop: also process due meeting reminders once a day here.
    // (For timely meeting alerts, point an external scheduler at
    // GET /api/cron/process-reminders every ~15 minutes — Vercel Hobby
    // crons cannot run more often than daily.)
    let meetingRemindersProcessed = false;
    try {
      await processUpcomingReminders();
      meetingRemindersProcessed = true;
    } catch (reminderError) {
      console.warn("Daily meeting reminder backstop failed:", reminderError);
    }

    return NextResponse.json({
      success: true,
      checked,
      sent: counts,
      meetingRemindersProcessed,
      executedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return handlePlanExpiryReminders(request);
}

export async function POST(request: NextRequest) {
  return handlePlanExpiryReminders(request);
}
