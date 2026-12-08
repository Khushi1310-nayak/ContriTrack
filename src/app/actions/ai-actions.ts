"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireWorkspaceMember } from "@/lib/server-auth";
import { getCurrentPlanPeriod, getEffectiveWorkspacePlan, WORKSPACE_PLANS } from "@/lib/workspace-plans";
import { 
  AIInsight, 
  Prisma,
  UserContributionAnalytics, 
  BurnoutSignal, 
  ProductivityForecast, 
  TeamParityAnalysis 
} from "@prisma/client";

export interface CollaboratorTelemetry {
  userId: string;
  fullName: string;
  role: string;
  githubUsername: string;
  avatarUrl: string;
  openTasksCount: number;
}

export interface OverloadedMember {
  userId: string;
  fullName: string;
  openTasks: number;
  overdue: number;
}

export interface UnderperformingMember {
  userId: string;
  fullName: string;
  overdueCount: number;
  commits: number;
}

export interface FreeRiderFlag {
  userId: string;
  fullName: string;
  missedWorkloads: boolean;
  commits: number;
}

interface TelemetryPayload {
  success: boolean;
  insights: AIInsight[];
  analytics: UserContributionAnalytics | null;
  burnout: BurnoutSignal | null;
  forecast: ProductivityForecast | null;
  parity: TeamParityAnalysis | null;
  collaborators: CollaboratorTelemetry[];
  rateLimited?: boolean;
  rateLimitRemaining?: number;
  quotaExceeded?: boolean;
  aiQuota?: {
    plan: string;
    planName: string;
    used: number;
    limit: number;
    resetsAt: string;
  };
  aiProviderStatus?: "generated" | "rules" | "unavailable" | "provider-limited" | "budget-exhausted";
  budgetExceeded?: boolean;
}

/**
 * 1. Calculate and fetch real-time AI Insights and Telemetry
 */
export async function generateOrGetWorkspaceAIInsights(
  workspaceId: string,
  _userId: string,
  options: { requestNewAI?: boolean } = {}
): Promise<TelemetryPayload> {
  try {
    const { authUser } = await requireWorkspaceMember(workspaceId);
    const userId = authUser.uid;
    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) throw new Error("Workspace not found.");

    const now = new Date();
    const plan = getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt, now);
    const planPeriod = getCurrentPlanPeriod(workspace.planPeriodStartedAt, now);
    const planLimits = WORKSPACE_PLANS[plan];
    const quotaUsed = await prisma.workspaceAIUsage.count({
      where: {
        workspaceId,
        status: "SUCCESS",
        createdAt: { gte: planPeriod.startsAt, lt: planPeriod.endsAt },
      },
    });
    const aiQuota = {
      plan,
      planName: planLimits.label,
      used: quotaUsed,
      limit: planLimits.aiGenerationsPerSemester,
      resetsAt: planPeriod.endsAt.toISOString(),
    };
    const requestNewAI = options.requestNewAI === true;

    if (requestNewAI && quotaUsed >= aiQuota.limit) {
      return {
        success: false,
        insights: [],
        analytics: null,
        burnout: null,
        forecast: null,
        parity: null,
        collaborators: [],
        quotaExceeded: true,
        aiQuota,
      };
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    const openRouterModel = process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free";
    const configuredBudget = Number.parseFloat(process.env.OPENROUTER_MONTHLY_BUDGET_USD || "5");
    const monthlyBudgetUsd = Number.isFinite(configuredBudget) && configuredBudget >= 0 ? configuredBudget : 5;
    const configuredEstimate = Number.parseFloat(process.env.OPENROUTER_ESTIMATED_COST_PER_GENERATION_USD || "0.0005");
    const reservationEstimateUsd = openRouterModel.endsWith(":free")
      ? 0
      : Number.isFinite(configuredEstimate) && configuredEstimate >= 0 ? configuredEstimate : 0.0005;
    let usageReservationId: string | null = null;
    let providerRateLimited = false;
    let providerUnavailable = false;
    let budgetExceeded = false;
    let providerRetryAfter = 0;

    if (requestNewAI && openRouterKey) {
      const reservation = await prisma.$transaction(async (transaction) => {
        const minuteStart = new Date(Date.now() - 60 * 1000);
        const hourStart = new Date(Date.now() - 60 * 60 * 1000);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const staleReservationCutoff = new Date(Date.now() - 2 * 60 * 1000);
        await transaction.workspaceAIUsage.updateMany({
          where: { workspaceId, status: "PENDING", createdAt: { lt: staleReservationCutoff } },
          data: { status: "FAILED", completedAt: new Date() },
        });
        const [semesterCount, minuteCount, hourCount, oldestMinute, oldestHour, monthSpend] = await Promise.all([
          transaction.workspaceAIUsage.count({
            where: { workspaceId, status: { in: ["SUCCESS", "PENDING"] }, createdAt: { gte: planPeriod.startsAt, lt: planPeriod.endsAt } },
          }),
          transaction.workspaceAIUsage.count({ where: { workspaceId, createdAt: { gte: minuteStart } } }),
          transaction.workspaceAIUsage.count({ where: { workspaceId, createdAt: { gte: hourStart } } }),
          transaction.workspaceAIUsage.findFirst({ where: { workspaceId, createdAt: { gte: minuteStart } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
          transaction.workspaceAIUsage.findFirst({ where: { workspaceId, createdAt: { gte: hourStart } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
          transaction.workspaceAIUsage.aggregate({
            where: { status: { in: ["SUCCESS", "PENDING"] }, createdAt: { gte: monthStart } },
            _sum: { estimatedCostUsd: true },
          }),
        ]);

        if (semesterCount >= aiQuota.limit) return { reason: "quota" as const };
        if ((monthSpend._sum.estimatedCostUsd || 0) + reservationEstimateUsd > monthlyBudgetUsd) return { reason: "budget" as const };
        if (minuteCount >= 3 && oldestMinute) {
          return { reason: "provider" as const, retryAfter: Math.max(1, Math.ceil((oldestMinute.createdAt.getTime() + 60_000 - Date.now()) / 1000)) };
        }
        if (hourCount >= 10 && oldestHour) {
          return { reason: "provider" as const, retryAfter: Math.max(1, Math.ceil((oldestHour.createdAt.getTime() + 3_600_000 - Date.now()) / 1000)) };
        }

        const usage = await transaction.workspaceAIUsage.create({
          data: { workspaceId, userId, provider: openRouterModel, periodStartedAt: planPeriod.startsAt, estimatedCostUsd: reservationEstimateUsd },
          select: { id: true },
        });
        return { reason: "reserved" as const, id: usage.id };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

      if (reservation.reason === "quota") {
        return { success: false, insights: [], analytics: null, burnout: null, forecast: null, parity: null, collaborators: [], quotaExceeded: true, aiQuota };
      }
      if (reservation.reason === "budget") {
        budgetExceeded = true;
      }
      if (reservation.reason === "provider") {
        return { success: false, insights: [], analytics: null, burnout: null, forecast: null, parity: null, collaborators: [], rateLimited: true, rateLimitRemaining: reservation.retryAfter, aiQuota, aiProviderStatus: "provider-limited" };
      }
      if (reservation.reason === "reserved") usageReservationId = reservation.id;
    } else if (requestNewAI) {
      providerUnavailable = true;
    }

    // -------------------------------------------------------------
    // 1. DATA GATHERING & ANALYTICS PIPELINE
    // -------------------------------------------------------------
    // Query active workspace collaborators
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId }
    });

    // Query active tasks
    const tasks = await prisma.task.findMany({
      where: { workspaceId }
    });

    const collaborators = await Promise.all(
      members.map(async (m) => {
        const prof = await prisma.userProfile.findUnique({
          where: { userId: m.userId }
        });
        const openTasksCount = tasks.filter((t) => t.assigneeId === m.userId && t.status !== "completed").length;
        return {
          userId: m.userId,
          fullName: prof?.fullName || "Collaborator",
          role: m.role || "Contributor",
          githubUsername: m.githubUsername || prof?.githubUsername || "",
          avatarUrl: prof?.avatarUrl || m.avatarUrl || "",
          openTasksCount
        };
      })
    );

    // Query meetings attended inside this workspace
    const meetings = await prisma.meetingParticipant.findMany({
      where: {
        meeting: { workspaceId }
      }
    });

    // Query github repository metrics to cross-reference commits
    const repoMetrics = await prisma.contributionMetric.findMany({
      where: { workspaceId }
    });

    // Calculate core statistics for current user
    const userTasks = tasks.filter((t) => t.assigneeId === userId);
    const userCompletedTasks = userTasks.filter((t) => t.status === "completed");
    const userOverdueTasks = userTasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "completed");
    
    const taskCompletionRate = userTasks.length > 0 
      ? (userCompletedTasks.length / userTasks.length) * 100 
      : 100;

    const userMeetings = meetings.filter((m) => m.userId === userId);
    const attendedMeetings = userMeetings.filter((m) => m.attendanceStatus === "attended");
    const meetingAttendance = userMeetings.length > 0
      ? (attendedMeetings.length / userMeetings.length) * 100
      : 100;

    const userCommits = repoMetrics
      .filter((rm) => rm.userId === userId)
      .reduce((sum, rm) => sum + rm.commits, 0);

    const userPRs = repoMetrics
      .filter((rm) => rm.userId === userId)
      .reduce((sum, rm) => sum + rm.pullRequests, 0);

    const userIssues = repoMetrics
      .filter((rm) => rm.userId === userId)
      .reduce((sum, rm) => sum + rm.issuesClosed, 0);

    // Calculate interactive telemetry scores
    const collaborationScore = Math.min(100, Math.max(0, (taskCompletionRate * 0.4) + (meetingAttendance * 0.3) + (Math.min(5, userCommits) * 6)));
    const workloadScore = Math.min(100, (userTasks.filter((t) => t.status !== "completed").length * 20));
    
    // Stress & burnout metrics computed from real workspace task & activity timestamps
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentActivities = await prisma.taskActivity.findMany({
      where: {
        userId,
        createdAt: { gte: sevenDaysAgo },
        task: { workspaceId }
      },
      select: { createdAt: true }
    });
    const lateSessions = recentActivities.filter((act) => {
      const hour = new Date(act.createdAt).getHours();
      return hour >= 22 || hour < 5;
    }).length;
    const overtimeDetected = userTasks.filter((t) => t.status === "in_progress").length > 3 || lateSessions > 3;
    const taskOverflow = Math.max(0, userTasks.filter((t) => t.status !== "completed").length - 3);
    const missedDeadlines = userOverdueTasks.length;
    
    const stressLevel = Math.min(100, (taskOverflow * 15) + (missedDeadlines * 20) + (overtimeDetected ? 25 : 0));
    const burnoutScore = stressLevel;

    // Inactivity signals
    const inactivityScore = userTasks.length === 0 || (userCommits === 0 && userCompletedTasks.length === 0) ? 80 : 10;

    // -------------------------------------------------------------
    // 2. DATABASE PERSISTENCE UPDATE (Supabase Synced)
    // -------------------------------------------------------------
    // Upsert User Analytics
    const analytics = await prisma.userContributionAnalytics.upsert({
      where: { userId },
      update: {
        commits: userCommits,
        pullRequests: userPRs,
        issuesClosed: userIssues,
        taskCompletionRate,
        meetingAttendance,
        collaborationScore,
        workloadScore,
        burnoutScore,
        inactivityScore
      },
      create: {
        userId,
        commits: userCommits,
        pullRequests: userPRs,
        issuesClosed: userIssues,
        taskCompletionRate,
        meetingAttendance,
        collaborationScore,
        workloadScore,
        burnoutScore,
        inactivityScore
      }
    });

    // Passive page refreshes reuse the latest signal; explicit generation records a new one.
    const burnout = requestNewAI
      ? await prisma.burnoutSignal.create({
          data: {
            userId,
            stressLevel,
            overtimeDetected,
            inactivityDetected: inactivityScore > 50,
            missedDeadlines,
            taskOverflow
          }
        })
      : await prisma.burnoutSignal.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } });

    // -------------------------------------------------------------
    // 3. TEAM LEVEL PARITY & FREE-RIDER ALGORITHMIC CALCULATION
    // -------------------------------------------------------------
    const overloadedMembers: OverloadedMember[] = [];
    const underperformingMembers: UnderperformingMember[] = [];
    const freeRiderFlags: FreeRiderFlag[] = [];

    // Analyze teammates workload balancing
    for (const member of collaborators) {
      const mId = member.userId;
      const mTasks = tasks.filter((t) => t.assigneeId === mId);
      const mOpen = mTasks.filter((t) => t.status !== "completed");
      const mOverdue = mTasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "completed");
      const mMetrics = repoMetrics.filter((rm) => rm.userId === mId);
      const mCommits = mMetrics.reduce((sum, rm) => sum + rm.commits, 0);

      // Overloaded condition
      if (mOpen.length >= 4) {
        overloadedMembers.push({
          userId: mId,
          fullName: member.fullName,
          openTasks: mOpen.length,
          overdue: mOverdue.length
        });
      }

      // Free Rider condition: minimal active commits + minimal open tasks in sprint
      if (mOpen.length === 0 && mCommits === 0 && mTasks.length > 0) {
        freeRiderFlags.push({
          userId: mId,
          fullName: member.fullName,
          missedWorkloads: true,
          commits: 0
        });
      }

      // Underperforming condition
      if (mOverdue.length >= 2 || (mTasks.length > 0 && mOpen.length > 0 && mCommits === 0)) {
        underperformingMembers.push({
          userId: mId,
          fullName: member.fullName,
          overdueCount: mOverdue.length,
          commits: mCommits
        });
      }
    }

    const workloadBalanceScore = Math.max(0, 100 - (overloadedMembers.length * 15) - (freeRiderFlags.length * 20));

    const parity = await prisma.teamParityAnalysis.upsert({
      where: { workspaceId },
      update: {
        overloadedMembers: JSON.stringify(overloadedMembers),
        underperformingMembers: JSON.stringify(underperformingMembers),
        freeRiderFlags: JSON.stringify(freeRiderFlags),
        workloadBalanceScore
      },
      create: {
        workspaceId,
        overloadedMembers: JSON.stringify(overloadedMembers),
        underperformingMembers: JSON.stringify(underperformingMembers),
        freeRiderFlags: JSON.stringify(freeRiderFlags),
        workloadBalanceScore
      }
    });

    // -------------------------------------------------------------
    // 4. PRODUCTIVITY VELOCITY FORECASTING
    // -------------------------------------------------------------
    const completedTasks = tasks.filter((t) => t.status === "completed");
    const sprintVelocity = completedTasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 80;
    
    // Predicted completion probability based on velocity and overdue ratios
    const delayRatio = tasks.length > 0 ? (tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "completed").length / tasks.length) : 0;
    const predictedCompletion = Math.max(20, Math.min(100, sprintVelocity - (delayRatio * 120)));

    const estimatedDelaysList = underperformingMembers.map((m) => m.fullName);
    
    // Create adaptive recommendations via OpenRouter API (Fallback to heuristics if unavailable)
    let dynamicRecs: string[] = [];
    let insightsData: Omit<AIInsight, "id" | "createdAt">[] = [];
    let usedAI = false;

    if (requestNewAI && openRouterKey && usageReservationId) {
      try {
        const promptContext = `
          Analyze the following team telemetry data and provide insights:
          - Overloaded Members: ${JSON.stringify(overloadedMembers.map(m => m.fullName))}
          - Underperforming Members: ${JSON.stringify(underperformingMembers.map(m => m.fullName))}
          - Free Rider Flags: ${JSON.stringify(freeRiderFlags.map(m => m.fullName))}
          - User Stress Level: ${stressLevel}%
          - Burnout Score: ${burnoutScore}%
          - Task Overflow: ${taskOverflow}
          - Missed Deadlines: ${missedDeadlines}
          - Overtime Detected: ${overtimeDetected}
          - Workload Balance Score: ${workloadBalanceScore}
          - Sprint Velocity: ${sprintVelocity}%
          - Predicted Completion: ${predictedCompletion}%

          Respond STRICTLY with valid JSON in the exact following format, with no other markdown text:
          {
            "recommendations": [
              "String recommendation 1",
              "String recommendation 2"
            ],
            "insights": [
              {
                "insightType": "burnout" | "parity" | "freerider" | "recommendation",
                "severity": "critical" | "warning" | "info",
                "title": "String title",
                "description": "String description",
                "confidenceScore": 0.95
              }
            ]
          }
        `;

        const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${openRouterKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: openRouterModel,
            max_tokens: 400,
            messages: [{ role: "user", content: promptContext }]
          }),
          signal: AbortSignal.timeout(20_000),
        });

        if (aiResponse.ok) {
          const data = await aiResponse.json();
          let content = data.choices?.[0]?.message?.content || "";
          
          // Strip out markdown backticks if returned by the LLM
          content = content.replace(/```json/g, '').replace(/```/g, '').trim();

          if (content) {
            const parsed = JSON.parse(content);
            if (Array.isArray(parsed.recommendations) && Array.isArray(parsed.insights)) {
              dynamicRecs = parsed.recommendations;
              insightsData = parsed.insights.map((ins: { insightType: string; severity: string; title: string; description: string; confidenceScore: number }) => ({
                workspaceId,
                userId,
                insightType: ins.insightType,
                severity: ins.severity,
                title: ins.title,
                description: ins.description,
                confidenceScore: ins.confidenceScore
              }));
              usedAI = true;
              const providerUsage = data.usage as {
                prompt_tokens?: number;
                completion_tokens?: number;
                cost?: number;
                total_cost?: number;
              } | undefined;
              const providerReportedCost = providerUsage?.cost ?? providerUsage?.total_cost;
              const parsedReportedCost = Number(providerReportedCost);
              const reportedCost = providerReportedCost === undefined
                ? reservationEstimateUsd
                : Number.isFinite(parsedReportedCost) ? parsedReportedCost : reservationEstimateUsd;
              await prisma.workspaceAIUsage.update({
                where: { id: usageReservationId },
                data: {
                  status: "SUCCESS",
                  inputTokens: providerUsage?.prompt_tokens ?? null,
                  outputTokens: providerUsage?.completion_tokens ?? null,
                  estimatedCostUsd: Number.isFinite(reportedCost) ? reportedCost : 0,
                  completedAt: new Date(),
                },
              });
            }
          }
        } else {
          providerUnavailable = true;
          providerRateLimited = aiResponse.status === 429;
          if (providerRateLimited) {
            providerRetryAfter = Number.parseInt(aiResponse.headers.get("retry-after") || "60", 10) || 60;
          }
        }
      } catch (err) {
        providerUnavailable = true;
        console.error("OpenRouter API failed, falling back to heuristics:", err);
      }
    }

    if (!usedAI && usageReservationId) {
      await prisma.workspaceAIUsage.update({
        where: { id: usageReservationId },
        data: { status: "FAILED", completedAt: new Date() },
      }).catch((usageError) => {
        console.error("Failed to release AI generation reservation:", usageError);
      });
    }

    // Fallback if AI was not configured or failed
    if (!usedAI) {
      if (overloadedMembers.length > 0) {
        dynamicRecs.push(`Workload imbalance detected! Overloaded members like ${overloadedMembers[0].fullName} could delay the sprint completion timeline.`);
      }
      if (freeRiderFlags.length > 0) {
        dynamicRecs.push(`Active contribution gaps observed! Teammate ${freeRiderFlags[0].fullName} is flagged for zero commits in the active repo.`);
      }
      if (stressLevel > 60) {
        dynamicRecs.push("High stress levels warning! Consider scheduling a task distribution sync session to protect your teammates from burning out.");
      }
      if (dynamicRecs.length === 0) {
        dynamicRecs.push("Sprint trajectory is stable. Continue maintaining consistent task reviews and push schedules.");
      }

      // 1. Burnout Insight
      if (burnoutScore > 50) {
        insightsData.push({
          workspaceId,
          userId,
          insightType: "burnout",
          severity: "critical",
          title: "Workload Stress Alarm",
          description: `Stress score at ${Math.round(burnoutScore)}% due to late-night active sessions and ${missedDeadlines} overdue tasks. Consider distributing assignment weights.`,
          confidenceScore: 0.94
        });
      }

      // 2. Parity Insight
      if (workloadBalanceScore < 80 && overloadedMembers.length > 0) {
        insightsData.push({
          workspaceId,
          userId,
          insightType: "parity",
          severity: "warning",
          title: "Load Balancing Action Triggered",
          description: `Recommended task redistribution: balance Open tasks from overloaded member ${overloadedMembers[0].fullName} to stabilize velocity.`,
          confidenceScore: 0.88
        });
      }

      // 3. Free Rider Insight
      if (freeRiderFlags.length > 0) {
        insightsData.push({
          workspaceId,
          userId,
          insightType: "freerider",
          severity: "warning",
          title: "Teammate Contribution Warning",
          description: `${freeRiderFlags[0].fullName} displays low repository presence with zero commits this period. Please verify workspace branch connections.`,
          confidenceScore: 0.91
        });
      }

      // 4. Forecast Insight
      insightsData.push({
        workspaceId,
        userId,
        insightType: "recommendation",
        severity: "info",
        title: "Sprint Productivity Target",
        description: `Projected completion probability is ${Math.round(predictedCompletion)}% at a sprint velocity of ${Math.round(sprintVelocity)} tasks/sprint.`,
        confidenceScore: 0.85
      });
    }

    const forecast = await prisma.productivityForecast.upsert({
      where: { workspaceId },
      update: {
        sprintVelocity,
        predictedCompletion,
        estimatedDelays: JSON.stringify(estimatedDelaysList),
        aiRecommendations: JSON.stringify(dynamicRecs)
      },
      create: {
        workspaceId,
        sprintVelocity,
        predictedCompletion,
        estimatedDelays: JSON.stringify(estimatedDelaysList),
        aiRecommendations: JSON.stringify(dynamicRecs)
      }
    });

    // Only explicit requests write insight history; background refreshes read the latest entries.
    const savedInsights = requestNewAI
      ? await Promise.all(insightsData.map((data) => prisma.aIInsight.create({ data })))
      : await prisma.aIInsight.findMany({
          where: { workspaceId, userId },
          orderBy: { createdAt: "desc" },
          take: 10,
        });

    return {
      success: true,
      insights: savedInsights,
      analytics,
      burnout,
      forecast,
      parity,
      collaborators,
      aiQuota: {
        ...aiQuota,
        used: quotaUsed + (usedAI ? 1 : 0),
      },
      aiProviderStatus: usedAI
        ? "generated"
        : providerRateLimited
          ? "provider-limited"
          : budgetExceeded
            ? "budget-exhausted"
          : providerUnavailable
            ? "unavailable"
            : "rules",
      budgetExceeded,
      rateLimitRemaining: providerRateLimited ? providerRetryAfter : undefined,
    };

  } catch (error) {
    console.error("Error inside generateOrGetWorkspaceAIInsights telemetry engine:", error);
    return {
      success: false,
      insights: [],
      analytics: null,
      burnout: null,
      forecast: null,
      parity: null,
      collaborators: []
    };
  }
}

/**
 * 2. Auto-Redistribute Workspace Tasks: Transfer task workloads transactionally in Supabase PostgreSQL
 */
export async function autoRedistributeWorkspaceTasks(
  workspaceId: string,
  _userId: string
): Promise<{ success: boolean; message: string }> {
  try {
    const { authUser } = await requireWorkspaceMember(workspaceId);
    const userId = authUser.uid;
    // 1. Fetch active tasks and parity analysis
    const tasks = await prisma.task.findMany({
      where: { workspaceId, status: { not: "completed" } }
    });

    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId }
    });

    if (members.length < 2) {
      return { success: false, message: "Workspace requires at least two members for redistribution calculations." };
    }

    // 2. Identify overloaded members and underloaded members
    const memberTaskCounts = new Map<string, string[]>();
    for (const m of members) {
      memberTaskCounts.set(m.userId, []);
    }

    for (const t of tasks) {
      if (t.assigneeId && memberTaskCounts.has(t.assigneeId)) {
        memberTaskCounts.get(t.assigneeId)!.push(t.id);
      }
    }

    // Sort to find overloaded member (most tasks) and underloaded member (least tasks)
    const sortedMembers = Array.from(memberTaskCounts.entries())
      .sort((a, b) => b[1].length - a[1].length);

    const [overloadedUserId, overloadedTaskIds] = sortedMembers[0];
    const [underloadedUserId, underloadedTaskIds] = sortedMembers[sortedMembers.length - 1];

    if (overloadedTaskIds.length < 3 || overloadedTaskIds.length - underloadedTaskIds.length < 2) {
      return { success: false, message: "Task workload parity is already balanced across workspace collaborators." };
    }

    // 3. Re-assign the most urgent open task from overloaded to underloaded member
    const taskToMoveId = overloadedTaskIds[0];
    const taskToMove = tasks.find((t) => t.id === taskToMoveId);

    if (!taskToMove) {
      return { success: false, message: "No appropriate task located for redistribution." };
    }

    // Fetch user details for notification logs
    const [overloadedUser, underloadedUser] = await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: overloadedUserId } }),
      prisma.userProfile.findUnique({ where: { userId: underloadedUserId } })
    ]);

    const overloadedName = overloadedUser?.fullName || "Overloaded Collaborator";
    const underloadedName = underloadedUser?.fullName || "Underloaded Collaborator";

    // Transactionally update the database
    await prisma.$transaction([
      prisma.task.update({
        where: { id: taskToMoveId },
        data: { assigneeId: underloadedUserId }
      }),
      // Log task activity audit trail
      prisma.taskActivity.create({
        data: {
          taskId: taskToMoveId,
          userId,
          actionType: "assignee_change",
          metadata: `AI Workload Balance: Reassigned task from overloaded collaborator ${overloadedName} to ${underloadedName} to sustain sprint velocity.`
        }
      }),
      // Create global workspace audit log
      prisma.teamActivity.create({
        data: {
          workspaceId,
          userId,
          userFullName: "AI Parity Engine",
          activityType: "task_completed",
          metadata: `Reassigned task "${taskToMove.title}" from ${overloadedName} to ${underloadedName} for workload parity optimization.`
        }
      })
    ]);

    // Create unique notification alert for the underloaded user
    await prisma.notification.create({
      data: {
        workspaceId,
        receiverId: underloadedUserId,
        senderId: userId,
        type: "task",
        title: "⚖️ AI Workload Balance Assignment",
        message: `AI Engine assigned task "${taskToMove.title}" to you to support overloaded teammate ${overloadedName}.`,
        priority: "medium"
      }
    });

    revalidatePath("/dashboard");

    return {
      success: true,
      message: `Successfully transferred task "${taskToMove.title}" from overloaded collaborator ${overloadedName} to ${underloadedName}.`
    };

  } catch (error) {
    console.error("Error inside autoRedistributeWorkspaceTasks redistribution engine:", error);
    return { success: false, message: error instanceof Error ? error.message : String(error) };
  }
}
