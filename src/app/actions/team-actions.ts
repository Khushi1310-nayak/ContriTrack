"use server";

import { prisma } from "@/lib/db";
import {
  Workspace,
  WorkspaceMember,
  TeamActivity,
  MemberPresence,
  ContributionSummary,
  Prisma
} from "@prisma/client";
import {
  requireAuthenticatedUser,
  requireWorkspaceMember,
  resolveCandidateUserIds,
} from "@/lib/server-auth";
import { getEffectiveWorkspacePlan, WORKSPACE_PLANS } from "@/lib/workspace-plans";
import { dispatchWebhookEvent } from "@/lib/webhook-dispatcher";
import { after } from "next/server";
import crypto from "crypto";

/** Cryptographically random invite code (6 chars from an unambiguous alphabet). */
function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[crypto.randomInt(alphabet.length)];
  }
  return `CT-${code}`;
}

/**
 * Helper to dynamically rotate a workspace's invite code if it was updated more than 5 minutes ago.
 * This guarantees 100% dynamic rotation with zero background scheduler dependencies.
 */
export async function rotateInviteCodeIfExpired(workspace: Workspace): Promise<Workspace> {
  const fiveMinutesInMs = 5 * 60 * 1000;
  const timeSinceUpdate = Date.now() - new Date(workspace.inviteCodeUpdatedAt).getTime();

  if (timeSinceUpdate > fiveMinutesInMs) {
    const newInviteCode = generateInviteCode();
    try {
      const updated = await prisma.workspace.update({
        where: { id: workspace.id },
        data: {
          inviteCode: newInviteCode,
          inviteCodeUpdatedAt: new Date()
        }
      });
      return updated;
    } catch (e) {
      console.error("Failed to automatically rotate invite code:", e);
    }
  }
  return workspace;
}

/**
 * Fetch all workspaces where the user is an active member.
 */
export async function fetchUserWorkspaces(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();

    // Workspace memberships are always created with the Firebase UID.
    // Do NOT fall back to email-resolved ids here: a brand-new account that
    // reuses an email (e.g. password signup while an older Google sign-in
    // account exists) must start with an empty workspace list and create
    // its own workspace instead of inheriting another account's workspaces.
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: authUser.uid },
      include: { workspace: true }
    });

    const rawWorkspaces = memberships.map((m: { workspace: Workspace }) => m.workspace);

    // Apply dynamic 5-minute lazy-rotation check & update
    const workspaces = await Promise.all(
      rawWorkspaces.map(async (ws) => {
        return await rotateInviteCodeIfExpired(ws);
      })
    );

    return { success: true, workspaces };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to fetch user workspaces:", err);
    return { success: false, error: err.message || "Failed to load workspaces." };
  }
}

/**
 * Create a brand-new workspace with an auto-generated unique invite code.
 */
export async function createWorkspace(name: string, _ownerId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const ownerId = authUser.uid;
    if (!name.trim()) {
      return { success: false, error: "Workspace name cannot be empty." };
    }

    const inviteCode = generateInviteCode();

    const workspace = await prisma.workspace.create({
      data: {
        name,
        ownerId,
        inviteCode,
        members: {
          create: {
            userId: ownerId,
            role: "Owner",
            activityStatus: "online"
          }
        }
      }
    });

    // Add activity
    await prisma.teamActivity.create({
      data: {
        workspaceId: workspace.id,
        userId: ownerId,
        userFullName: "System",
        activityType: "join",
        metadata: `Created workspace "${name}".`
      }
    });

    return { success: true, workspace };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to create workspace:", err);
    return { success: false, error: err.message || "Failed to create workspace." };
  }
}

/**
 * Join an existing workspace using a unique 8-character invite code.
 */
export async function joinWorkspace(inviteCode: string, _userId?: string, fullName?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    const candidateIds = await resolveCandidateUserIds(authUser);
    const resolvedFullName = fullName?.trim() || authUser.name || authUser.email?.split("@")[0] || "Teammate";
    const code = inviteCode.trim().toUpperCase();
    const workspace = await prisma.workspace.findUnique({
      where: { inviteCode: code }
    });

    if (!workspace) {
      return { success: false, error: "Invalid invite code. Workspace not found." };
    }

    // Check if invite code has expired (5 minutes)
    const fiveMinutesInMs = 5 * 60 * 1000;
    const timeSinceUpdate = Date.now() - new Date(workspace.inviteCodeUpdatedAt).getTime();
    if (timeSinceUpdate > fiveMinutesInMs) {
      await rotateInviteCodeIfExpired(workspace);
      return { success: false, error: "This invite code has expired (valid for 5 mins). Please ask the host for a fresh code." };
    }

    // Check if user is already a member
    const existingMember = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId: workspace.id,
        userId: { in: candidateIds }
      }
    });

    if (existingMember) {
      return { success: false, error: "You are already a member of this workspace." };
    }

    // Reserve a member slot and insert membership atomically to prevent concurrent over-cap joins.
    const member = await prisma.$transaction(async (transaction) => {
      const currentWorkspace = await transaction.workspace.findUnique({
        where: { id: workspace.id },
      });
      if (!currentWorkspace) throw new Error("Workspace no longer exists.");

      const existing = await transaction.workspaceMember.findFirst({
        where: { workspaceId: workspace.id, userId: { in: candidateIds } },
      });
      if (existing) throw new Error("You are already a member of this workspace.");

      const memberCount = await transaction.workspaceMember.count({
        where: { workspaceId: workspace.id },
      });
      const plan = getEffectiveWorkspacePlan(currentWorkspace.plan, currentWorkspace.planPeriodEndsAt);
      const memberLimit = WORKSPACE_PLANS[plan].memberLimit;
      if (memberCount >= memberLimit) {
        throw new Error(`${WORKSPACE_PLANS[plan].label} workspaces support up to ${memberLimit} members. The owner can request a plan upgrade to invite more people.`);
      }

      return transaction.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId,
          role: "Contributor",
          activityStatus: "online"
        }
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt) === "INSTITUTION") {
      const linkedHubs = await prisma.academicHubProject.findMany({
        where: { workspaceId: workspace.id, hub: { status: "ACTIVE" } },
        select: { hubId: true },
      });
      if (linkedHubs.length > 0) {
        await prisma.academicHubMember.createMany({
          data: linkedHubs.map((hubLink) => ({ hubId: hubLink.hubId, userId, role: "STUDENT" })),
          skipDuplicates: true,
        });
      }
    }

    // Register Activity
    await prisma.teamActivity.create({
      data: {
        workspaceId: workspace.id,
        userId,
        userFullName: resolvedFullName,
        activityType: "join",
        metadata: `${resolvedFullName} joined the workspace.`
      }
    });

    return { success: true, workspace, member };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to join workspace:", err);
    return { success: false, error: err.message || "Failed to join workspace." };
  }
}

/**
 * Fetch all roster teammates registered in a specific workspace, resolving presence, contribution indexes and names.
 */
export async function fetchWorkspaceTeammates(workspaceId: string) {
  try {
    await requireWorkspaceMember(workspaceId);
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId },
      orderBy: { role: "asc" }
    });

    const userIds = members.map((m: WorkspaceMember) => m.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } }
    });

    const profiles = await prisma.userProfile.findMany({
      where: { userId: { in: userIds } }
    });

    const presences = await prisma.memberPresence.findMany({
      where: { workspaceId }
    });

    const contributions = await prisma.contributionSummary.findMany({
      where: { workspaceId }
    });

    const formatted = members.map((m: WorkspaceMember) => {
      const user = users.find(u => u.id === m.userId);
      const profile = profiles.find(p => p.userId === m.userId);
      const presence = presences.find((p: MemberPresence) => p.userId === m.userId);
      const contribution = contributions.find((c: ContributionSummary) => c.userId === m.userId);

      return {
        id: m.id,
        userId: m.userId,
        fullName: user?.fullName || "Teammate",
        email: user?.email || "",
        role: m.role,
        contriTrackRole: profile?.roleInContriTrack || "Student",
        userType: profile?.userType || "Student",
        joinedAt: m.joinedAt.toISOString(),
        githubUsername: m.githubUsername || user?.githubUsername || "",
        avatarUrl: m.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user?.fullName || "TM")}`,
        contributionScore: m.contributionScore || contribution?.contributionScore || 0,
        activityStatus: presence?.onlineStatus || m.activityStatus || "offline",
        lastSeen: presence?.lastSeen ? presence.lastSeen.toISOString() : m.joinedAt.toISOString(),
        activeRepository: presence?.activeRepository || null,
        activeTask: presence?.activeTask || null,
        stats: {
          commits: contribution?.commits || 0,
          pullRequests: contribution?.pullRequests || 0,
          reviews: contribution?.reviews || 0,
          tasksCompleted: contribution?.tasksCompleted || 0,
          meetingsAttended: contribution?.meetingsAttended || 0
        }
      };
    });

    return { success: true, teammates: formatted };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to fetch workspace teammates:", err);
    return { success: false, error: err.message || "Failed to load teammates." };
  }
}

/**
 * Safely change a member's role (Owner | Admin | Contributor | Viewer) inside a workspace.
 */
export async function updateMemberRole(
  workspaceId: string,
  memberUserId: string,
  newRole: string,
  _requesterUserId?: string
) {
  try {
    // 1. Verify authenticated caller is Owner or Admin in this workspace
    const { role: requesterRole } = await requireWorkspaceMember(workspaceId, ["Owner", "Admin"]);

    // 2. Fetch target member details
    const targetMember = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: memberUserId
        }
      }
    });

    if (!targetMember) {
      return { success: false, error: "Target member not found in this workspace." };
    }

    if (targetMember.role === "Owner" && requesterRole !== "Owner") {
      return { success: false, error: "Only Owners can modify roles of other Owners." };
    }

    // 3. Update role
    const updated = await prisma.workspaceMember.update({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: memberUserId
        }
      },
      data: { role: newRole }
    });

    // 4. Resolve user details for logs
    const user = await prisma.user.findUnique({ where: { id: memberUserId } });
    const memberName = user?.fullName || "Teammate";

    await prisma.teamActivity.create({
      data: {
        workspaceId,
        userId: memberUserId,
        userFullName: memberName,
        activityType: "role_change",
        metadata: `Role of ${memberName} updated to "${newRole}".`
      }
    });

    return { success: true, member: updated };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to update member role:", err);
    return { success: false, error: err.message || "Failed to modify role." };
  }
}

/**
 * Remove a member from the workspace entirely (e.g. kicking or self-leave).
 */
export async function removeWorkspaceMember(
  workspaceId: string,
  memberUserId: string,
  _requesterUserId?: string
) {
  try {
    const { authUser, memberUserId: verifiedCallerId, role: requesterRole } = await requireWorkspaceMember(workspaceId);
    const isSelfLeave = memberUserId === verifiedCallerId || memberUserId === authUser.uid;

    if (!isSelfLeave && requesterRole !== "Owner" && requesterRole !== "Admin") {
      return { success: false, error: "Unauthorized. Insufficient permissions to remove members." };
    }

    const targetMember = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: memberUserId
        }
      }
    });

    if (!targetMember) {
      return { success: false, error: "Member not found in workspace." };
    }

    if (targetMember.role === "Owner" && !isSelfLeave) {
      return { success: false, error: "Workspace Owners cannot be removed. Transfer ownership first." };
    }

    // Handle Owner leaving the workspace
    if (targetMember.role === "Owner") {
      // 1. Delete associated tasks and meetings linked to this workspace first
      await prisma.task.deleteMany({ where: { workspaceId } });
      await prisma.meeting.deleteMany({ where: { workspaceId } });

      // 2. Delete the workspace itself (which automatically cascades to WorkspaceMember, TeamActivity, MemberPresence, ContributionSummary)
      await prisma.workspace.delete({ where: { id: workspaceId } });

      return { success: true };
    }

    // Remove member (non-owner)
    await prisma.workspaceMember.deleteMany({
      where: { workspaceId, userId: memberUserId }
    });

    // Also clear presence & contributions
    await prisma.memberPresence.deleteMany({
      where: { workspaceId, userId: memberUserId }
    });
    await prisma.contributionSummary.deleteMany({
      where: { workspaceId, userId: memberUserId }
    });

    // Add activity
    const user = await prisma.user.findUnique({ where: { id: memberUserId } });
    const memberName = user?.fullName || "Teammate";

    await prisma.teamActivity.create({
      data: {
        workspaceId,
        userId: memberUserId,
        userFullName: memberName,
        activityType: "role_change",
        metadata: isSelfLeave
          ? `${memberName} left the workspace.`
          : `${memberName} was removed from the workspace.`
      }
    });

    return { success: true };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to remove member:", err);
    return { success: false, error: err.message || "Failed to remove member." };
  }
}

/**
 * Register periodic online presence checks for active workspace members.
 */
export async function updateUserPresence(
  workspaceId: string,
  _userId: string,
  status: string, // "online" | "idle" | "offline"
  activeRepo?: string | null,
  activeTask?: string | null
) {
  try {
    const { memberUserId: userId } = await requireWorkspaceMember(workspaceId);
    const presence = await prisma.memberPresence.upsert({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId
        }
      },
      update: {
        onlineStatus: status,
        lastSeen: new Date(),
        activeRepository: activeRepo || null,
        activeTask: activeTask || null
      },
      create: {
        workspaceId,
        userId,
        onlineStatus: status,
        lastSeen: new Date(),
        activeRepository: activeRepo || null,
        activeTask: activeTask || null
      }
    });

    // Also update dynamic status cache on WorkspaceMember
    await prisma.workspaceMember.update({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId
        }
      },
      data: {
        activityStatus: status
      }
    });

    return { success: true, presence };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to update user presence:", err);
    return { success: false, error: err.message || "Failed to sync presence." };
  }
}

/**
 * Retrieve workspace event feed activity logs.
 */
export async function fetchWorkspaceActivities(workspaceId: string) {
  try {
    await requireWorkspaceMember(workspaceId);
    const activities = await prisma.teamActivity.findMany({
      where: {
        workspaceId,
        NOT: [
          { metadata: { contains: "Invite code rotated" } },
          { activityType: "invite_rotation" }
        ]
      },
      orderBy: { createdAt: "desc" },
      take: 20
    });

    const userIds = Array.from(new Set(activities.map(a => a.userId).filter(Boolean))) as string[];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } }
    });

    return {
      success: true,
      activities: activities.map((act: TeamActivity) => {
        const user = users.find(u => u.id === act.userId);
        return {
          id: act.id,
          userId: act.userId,
          fullName: user?.fullName || act.userFullName,
          activityType: act.activityType,
          metadata: act.metadata || "",
          createdAt: act.createdAt.toISOString()
        };
      })
    };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to fetch workspace activities:", err);
    return { success: false, error: err.message || "Failed to load activity logs." };
  }
}

/**
 * Aggregate authentic engineering telemetry contributions inside the database.
 * Merges Git Commits share, PR lines, Kanban completed tasks count, and Meeting RSVPs.
 */
export async function calculateWorkspaceContributions(workspaceId: string) {
  try {
    await requireWorkspaceMember(workspaceId);
    // 1. Fetch workspace members
    const members = await prisma.workspaceMember.findMany({ where: { workspaceId } });
    if (members.length === 0) return { success: true };

    const userIds = members.map((m: WorkspaceMember) => m.userId);
    const users = await prisma.user.findMany({ where: { id: { in: userIds } } });

    // 2. Fetch tasks in this workspace to identify linked repositories
    const tasks = await prisma.task.findMany({
      where: { workspaceId },
      select: { repositoryId: true, assigneeId: true, status: true }
    });

    const repoIds = Array.from(
      new Set(tasks.map(t => t.repositoryId).filter(Boolean))
    ) as string[];

    // 3. Batch-load every count with groupBy (was 3 sequential counts + 2
    // writes per member — 5N round-trips; now 3 grouped queries total).
    const [commitGroups, prGroups, meetingGroups] = await Promise.all([
      repoIds.length > 0
        ? prisma.commit.groupBy({ by: ["authorName"], where: { repoId: { in: repoIds } }, _count: { _all: true } })
        : Promise.resolve([] as Array<{ authorName: string; _count: { _all: number } }>),
      repoIds.length > 0
        ? prisma.pullRequest.groupBy({ by: ["authorName"], where: { repoId: { in: repoIds } }, _count: { _all: true } })
        : Promise.resolve([] as Array<{ authorName: string; _count: { _all: number } }>),
      prisma.meetingParticipant.groupBy({
        by: ["userId"],
        where: {
          userId: { in: userIds },
          attendanceStatus: { in: ["accepted", "attended"] },
          meeting: { workspaceId },
        },
        _count: { _all: true },
      }),
    ]);
    const commitsByAuthor = new Map(commitGroups.map((g) => [g.authorName, g._count._all]));
    const prsByAuthor = new Map(prGroups.map((g) => [g.authorName, g._count._all]));
    const meetingsByUser = new Map(meetingGroups.map((g) => [g.userId, g._count._all]));

    const memberScores: number[] = [];
    const writes: Array<ReturnType<typeof prisma.contributionSummary.upsert>> = [];
    for (const member of members) {
      const user = users.find(u => u.id === member.userId);
      if (!user) continue;

      const userGitUsername = member.githubUsername || user.githubUsername || user.fullName;
      const commitsCount = commitsByAuthor.get(userGitUsername) || 0;
      const prCount = prsByAuthor.get(userGitUsername) || 0;
      const completedTasksCount = tasks.filter(
        t => t.assigneeId === member.userId && t.status === "completed"
      ).length;
      const meetingRsvpsCount = meetingsByUser.get(member.userId) || 0;

      // Recalculate deep score: 10 per commit, 25 per PR, 15 per task completed, 10 per meeting attended
      const score = parseFloat(
        (commitsCount * 10.0 + prCount * 25.0 + completedTasksCount * 15.0 + meetingRsvpsCount * 10.0).toFixed(1)
      );

      writes.push(prisma.contributionSummary.upsert({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: member.userId
          }
        },
        update: {
          commits: commitsCount,
          pullRequests: prCount,
          tasksCompleted: completedTasksCount,
          meetingsAttended: meetingRsvpsCount,
          contributionScore: score
        },
        create: {
          workspaceId,
          userId: member.userId,
          commits: commitsCount,
          pullRequests: prCount,
          tasksCompleted: completedTasksCount,
          meetingsAttended: meetingRsvpsCount,
          contributionScore: score
        }
      }));

      // Also sync back to WorkspaceMember score cache for instant indexing
      writes.push(prisma.workspaceMember.update({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: member.userId
          }
        },
        data: {
          contributionScore: score
        }
      }));

      memberScores.push(score);
    }

    if (writes.length > 0) {
      await prisma.$transaction(writes);
    }

    // 4. Fairness threshold webhook alert (Jain's Fairness Index below 70%)
    if (memberScores.length > 1) {
      const sum = memberScores.reduce((a, b) => a + b, 0);
      const sumSq = memberScores.reduce((a, b) => a + b * b, 0);
      const fairness = sumSq > 0
        ? Math.round(((sum * sum) / (memberScores.length * sumSq)) * 100)
        : 100;
      if (fairness < 70) {
        after(() => dispatchWebhookEvent(workspaceId, "fairness.threshold_alert", {
          currentFairnessScore: fairness,
          status: "action_recommended",
        }));
      }
    }

    return { success: true };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to calculate workspace contributions:", err);
    return { success: false, error: err.message || "Failed to calculate contributions." };
  }
}

/**
 * Delete a workspace entirely (Owner only).
 */
export async function deleteWorkspace(workspaceId: string, _ownerId?: string) {
  try {
    await requireWorkspaceMember(workspaceId, ["Owner"]);
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId }
    });

    if (!workspace) {
      return { success: false, error: "Workspace not found." };
    }

    // 1. Delete associated tasks, meetings, summaries, presences, activities
    await prisma.task.deleteMany({ where: { workspaceId } });
    await prisma.meeting.deleteMany({ where: { workspaceId } });
    await prisma.teamActivity.deleteMany({ where: { workspaceId } });
    await prisma.memberPresence.deleteMany({ where: { workspaceId } });
    await prisma.contributionSummary.deleteMany({ where: { workspaceId } });

    // 2. Delete the workspace member references
    await prisma.workspaceMember.deleteMany({ where: { workspaceId } });

    // 3. Delete the workspace itself
    await prisma.workspace.delete({ where: { id: workspaceId } });

    return { success: true };
  } catch (error) {
    const err = error as Error;
    console.error("Failed to delete workspace:", err);
    return { success: false, error: err.message || "Failed to delete workspace." };
  }
}
