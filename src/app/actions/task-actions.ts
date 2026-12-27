"use server";

import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { getOctokit } from "@/lib/github-service";
import { decrypt } from "@/lib/crypto";
import { requireWorkspaceMember, resolveCandidateUserIds } from "@/lib/server-auth";
import { parseAndNotifyMentions } from "@/app/actions/notification-actions";
import { createNotification } from "@/lib/notifications";
import { dispatchWebhookEvent } from "@/lib/webhook-dispatcher";
import { after } from "next/server";

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority: string; // "low" | "medium" | "high" | "urgent"
  status: string; // "backlog" | "todo" | "in_progress" | "review" | "completed"
  labels?: string; // Comma-separated list
  dueDate?: string | null;
  estimatedHours?: number;
  repositoryId?: string | null;
  workspaceId: string;
  creatorId: string;
  assigneeId?: string | null;
}

/**
 * Fetch all tasks associated with a specific workspace or team repository
 */
export async function fetchWorkspaceTasks(workspaceId: string, repositoryId?: string) {
  try {
    await requireWorkspaceMember(workspaceId);
    const tasks = await prisma.task.findMany({
      where: {
        workspaceId,
        ...(repositoryId ? { repositoryId } : {}),
      },
      include: {
        assignee: true,
        creator: true,
        comments: {
          orderBy: { createdAt: "desc" },
          include: { user: true },
        },
        activities: {
          orderBy: { createdAt: "desc" },
          include: { user: true },
        },
        telemetry: true,
        repository: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return { success: true, tasks };
  } catch (error) {
    console.error("Failed to fetch workspace tasks:", error);
    return { success: false, error: "Failed to load tasks from database." };
  }
}

/**
 * Create a new task in the database and register an activity log
 */
export async function createWorkspaceTask(input: CreateTaskInput) {
  try {
    const { authUser } = await requireWorkspaceMember(input.workspaceId);
    const creatorId = authUser.uid;
    let assigneeId = input.assigneeId || null;
    let repositoryId = input.repositoryId || null;
    const workspaceId = input.workspaceId;

    // 1. Ensure creator User record exists in PostgreSQL
    if (creatorId) {
      const creatorExists = await prisma.user.findUnique({ where: { id: creatorId } });
      if (!creatorExists) {
        await prisma.user.create({
          data: {
            id: creatorId,
            fullName: "Contributor",
            email: `user_${creatorId.substring(0, 8)}@contritrack.app`,
            status: "ACTIVE"
          }
        }).catch(() => {});
      }
    }

    // 2. Validate assigneeId exists in PostgreSQL and is authorized in target workspace
    if (assigneeId) {
      const assigneeExists = await prisma.user.findUnique({ where: { id: assigneeId } });
      if (!assigneeExists) {
        assigneeId = null;
      } else if (workspaceId && workspaceId.trim() !== "") {
        const isMember = await prisma.workspaceMember.findFirst({
          where: { workspaceId, userId: assigneeId }
        });
        const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { ownerId: true } });
        const isOwner = ws?.ownerId === assigneeId;

        if (!isMember && !isOwner) {
          const workspaceHasMembers = await prisma.workspaceMember.count({ where: { workspaceId } });
          if (workspaceHasMembers > 0) {
            assigneeId = null;
          }
        }
      }
    }

    // 3. Validate repositoryId exists
    if (repositoryId) {
      const repoExists = await prisma.gitHubRepository.findUnique({ where: { id: repositoryId } });
      if (!repoExists) {
        repositoryId = null;
      }
    }

    const task = await prisma.task.create({
      data: {
        title: input.title,
        description: input.description || null,
        priority: input.priority,
        status: input.status,
        labels: input.labels || "",
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        estimatedHours: input.estimatedHours || 0,
        repositoryId: repositoryId,
        workspaceId: workspaceId,
        creatorId: creatorId,
        assigneeId: assigneeId,
      },
      include: {
        assignee: true,
        creator: true,
        telemetry: true,
      },
    });

    // Log the creation activity
    await prisma.taskActivity.create({
      data: {
        taskId: task.id,
        userId: creatorId,
        actionType: "create",
        metadata: `Created task "${input.title}"`,
      },
    });

    // Seed empty task telemetry
    await prisma.taskTelemetry.create({
      data: {
        taskId: task.id,
        commitCount: 0,
        pullRequestCount: 0,
        linesChanged: 0,
        contributionScore: 0.0,
      },
    });

    // Deliver webhook event to subscriptions (fire-and-forget)
    after(() => dispatchWebhookEvent(workspaceId, "task.created", {
      taskId: task.id,
      title: task.title,
      priority: task.priority,
      status: task.status,
      creatorName: task.creator?.fullName || "Teammate",
      assigneeId: task.assigneeId,
    }));

    // Notify assignee if assigned to someone else
    if (task.assigneeId && task.assigneeId !== task.creatorId) {
      await createNotification({
        workspaceId: task.workspaceId || "",
        senderId: task.creatorId || undefined,
        receiverId: task.assigneeId,
        type: "task",
        title: "📋 New Task Assigned",
        message: `${task.creator?.fullName || "A teammate"} assigned you a new task: "${task.title}"`,
        priority: task.priority.toLowerCase(),
        actionUrl: `/dashboard?tab=tasks&taskId=${task.id}`
      });
    }

    // Notify any mentioned users in the description
    if (task.description) {
      await parseAndNotifyMentions(
        task.description,
        task.workspaceId || "",
        task.creatorId || "",
        task.creator?.fullName || "Teammate",
        `/dashboard?tab=tasks&taskId=${task.id}`,
        "task description"
      );
    }

    return { success: true, task };
  } catch (error) {
    console.error("Failed to create task:", error);
    return { success: false, error: "Failed to save new task to database." };
  }
}

/**
 * Update the status of an existing task on drag-and-drop or state change
 */
export async function updateTaskStatus(taskId: string, newStatus: string, _userId?: string) {
  try {
    const existing = await prisma.task.findUnique({ where: { id: taskId } });
    if (!existing || !existing.workspaceId) {
      return { success: false, error: "Task not found." };
    }
    const { authUser } = await requireWorkspaceMember(existing.workspaceId);
    const userId = authUser.uid;

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: {
        status: newStatus,
        completedAt: newStatus === "completed" ? new Date() : null,
      },
      include: {
        assignee: true,
        creator: true,
        telemetry: true,
      },
    });

    // Log the status transition activity
    await prisma.taskActivity.create({
      data: {
        taskId,
        userId,
        actionType: "status_change",
        metadata: `Shifted status from "${existing.status}" to "${newStatus}"`,
      },
    });

    // Notify creator or assignee of status update if modified by another user
    const statusModifier = await prisma.user.findUnique({ where: { id: userId } });
    const modifierName = statusModifier?.fullName || "Teammate";

    // Deliver webhook event when a task transitions to completed (fire-and-forget)
    if (newStatus === "completed" && existing.status !== "completed") {
      after(() => dispatchWebhookEvent(updated.workspaceId, "task.completed", {
        taskId,
        title: updated.title,
        completedBy: modifierName,
      }));
    }

    if (updated.assigneeId && userId !== updated.assigneeId) {
      await createNotification({
        workspaceId: updated.workspaceId || "",
        senderId: userId,
        receiverId: updated.assigneeId,
        type: "task",
        title: "📋 Task Status Updated",
        message: `${modifierName} shifted "${updated.title}" status to "${newStatus}"`,
        priority: "medium",
        actionUrl: `/dashboard?tab=tasks&taskId=${taskId}`
      });
    }

    if (updated.creatorId && userId !== updated.creatorId) {
      await createNotification({
        workspaceId: updated.workspaceId || "",
        senderId: userId,
        receiverId: updated.creatorId,
        type: "task",
        title: "📋 Task Status Updated",
        message: `${modifierName} shifted "${updated.title}" status to "${newStatus}"`,
        priority: "medium",
        actionUrl: `/dashboard?tab=tasks&taskId=${taskId}`
      });
    }

    return { success: true, task: updated };
  } catch (error) {
    console.error("Failed to update task status:", error);
    return { success: false, error: "Failed to update status." };
  }
}

/**
 * Assign a task to a collaborator and register an activity log
 */
export async function updateTaskAssignee(taskId: string, assigneeId: string | null, _userId?: string) {
  try {
    const existing = await prisma.task.findUnique({ where: { id: taskId }, select: { workspaceId: true } });
    if (!existing || !existing.workspaceId) {
      return { success: false, error: "Task not found." };
    }
    const { authUser } = await requireWorkspaceMember(existing.workspaceId);
    const userId = authUser.uid;

    if (assigneeId) {
      const ws = await prisma.workspace.findUnique({
        where: { id: existing.workspaceId },
        select: { ownerId: true },
      });
      const isMember = await prisma.workspaceMember.findFirst({
        where: { workspaceId: existing.workspaceId, userId: assigneeId },
      });
      if (!isMember && ws?.ownerId !== assigneeId) {
        return { success: false, error: "Assignee must be a member of this workspace." };
      }
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: { assigneeId },
      include: {
        assignee: true,
        creator: true,
        telemetry: true,
      },
    });

    // Log assignee change activity
    const assigneeName = updated.assignee?.fullName || "Unassigned";
    await prisma.taskActivity.create({
      data: {
        taskId,
        userId,
        actionType: "assignee_change",
        metadata: `Assigned task to "${assigneeName}"`,
      },
    });

    // Notify assignee if not the user who changed assignment
    if (assigneeId && assigneeId !== userId) {
      const modifier = await prisma.user.findUnique({ where: { id: userId } });
      await createNotification({
        workspaceId: updated.workspaceId || "",
        senderId: userId,
        receiverId: assigneeId,
        type: "task",
        title: "📋 Task Assigned to You",
        message: `${modifier?.fullName || "A teammate"} assigned you task: "${updated.title}"`,
        priority: updated.priority.toLowerCase(),
        actionUrl: `/dashboard?tab=tasks&taskId=${taskId}`
      });
    }

    return { success: true, task: updated };
  } catch (error) {
    console.error("Failed to assign task:", error);
    return { success: false, error: "Assignment failed." };
  }
}

/**
 * Permanently delete a task
 */
export async function deleteWorkspaceTask(taskId: string) {
  try {
    const existing = await prisma.task.findUnique({ where: { id: taskId }, select: { workspaceId: true } });
    if (!existing || !existing.workspaceId) {
      return { success: false, error: "Task not found." };
    }
    await requireWorkspaceMember(existing.workspaceId);
    await prisma.task.delete({
      where: { id: taskId },
    });
    return { success: true };
  } catch (error) {
    console.error("Failed to delete task:", error);
    return { success: false, error: "Failed to delete task." };
  }
}

/**
 * Append a comment to a task
 */
export async function addTaskComment(taskId: string, _userId: string, content: string) {
  try {
    const taskObj = await prisma.task.findUnique({ where: { id: taskId } });
    if (!taskObj || !taskObj.workspaceId) {
      return { success: false, error: "Task not found." };
    }
    const { authUser } = await requireWorkspaceMember(taskObj.workspaceId);
    const userId = authUser.uid;

    const comment = await prisma.taskComment.create({
      data: {
        taskId,
        userId,
        content,
      },
      include: {
        user: true,
      },
    });

    // Log comment activity
    await prisma.taskActivity.create({
      data: {
        taskId,
        userId,
        actionType: "comment",
        metadata: `Added comment: "${content.substring(0, 30)}..."`,
      },
    });

    // Notify any mentioned users inside comment content, assignee, and creator
    if (taskObj) {
      const commenterName = comment.user?.fullName || "Teammate";

      // 1. Teammate mention notifications
      await parseAndNotifyMentions(
        content,
        taskObj.workspaceId || "",
        userId,
        commenterName,
        `/dashboard?tab=tasks&taskId=${taskId}`,
        "task comment"
      );

      // 2. Notify assignee if not the commenter
      if (taskObj.assigneeId && taskObj.assigneeId !== userId) {
        await createNotification({
          workspaceId: taskObj.workspaceId || "",
          senderId: userId,
          receiverId: taskObj.assigneeId,
          type: "task",
          title: "💬 New Comment on Assigned Task",
          message: `${commenterName} commented on "${taskObj.title}": "${content.substring(0, 60)}..."`,
          priority: "low",
          actionUrl: `/dashboard?tab=tasks&taskId=${taskId}`
        });
      }

      // 3. Notify creator if not the commenter and not the assignee
      if (taskObj.creatorId && taskObj.creatorId !== userId && taskObj.creatorId !== taskObj.assigneeId) {
        await createNotification({
          workspaceId: taskObj.workspaceId || "",
          senderId: userId,
          receiverId: taskObj.creatorId,
          type: "task",
          title: "💬 New Comment on Task",
          message: `${commenterName} commented on "${taskObj.title}": "${content.substring(0, 60)}..."`,
          priority: "low",
          actionUrl: `/dashboard?tab=tasks&taskId=${taskId}`
        });
      }
    }

    return { success: true, comment };
  } catch (error) {
    console.error("Failed to post comment:", error);
    return { success: false, error: "Failed to post comment." };
  }
}

/**
 * Fetch all available users authorized in the given workspace to facilitate assignee mapping
 */
export async function fetchWorkspaceUsers(workspaceId?: string) {
  try {
    if (!workspaceId || !workspaceId.trim()) {
      return { success: false, error: "Workspace ID is required." };
    }
    await requireWorkspaceMember(workspaceId);

    let whereClause: Prisma.UserWhereInput = {};

    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: { members: true }
    });

    if (workspace) {
      const memberUserIds = workspace.members.map(m => m.userId);
      if (workspace.ownerId) {
        memberUserIds.push(workspace.ownerId);
      }
      whereClause = {
        id: { in: Array.from(new Set(memberUserIds.filter(Boolean))) }
      };
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      orderBy: { fullName: "asc" },
    });

    // Deduplicate by lowercased email / ID to prevent duplicate user entries in dropdowns
    const uniqueUsersMap = new Map<string, typeof users[0]>();
    for (const u of users) {
      const key = (u.email || u.id).toLowerCase();
      if (!uniqueUsersMap.has(key)) {
        uniqueUsersMap.set(key, u);
      }
    }
    const uniqueUsers = Array.from(uniqueUsersMap.values());

    return { success: true, users: uniqueUsers };
  } catch (error) {
    console.error("Failed to fetch users:", error);
    return { success: false, error: "Failed to load collaborators." };
  }
}

/**
 * Fetch all active repositories linked in the workspace
 */
export async function fetchWorkspaceRepositories(workspaceId?: string) {
  try {
    if (!workspaceId || !workspaceId.trim()) {
      return { success: false, error: "Workspace ID is required." };
    }
    const { authUser } = await requireWorkspaceMember(workspaceId);
    const candidateIds = await resolveCandidateUserIds(authUser);

    const repos = await prisma.gitHubRepository.findMany({
      where: {
        OR: [
          { tasks: { some: { workspaceId } } },
          { academicHubProjects: { some: { workspaceId } } },
          { members: { some: { userId: { in: candidateIds } } } }
        ]
      },
      orderBy: { name: "asc" },
    });

    return { success: true, repositories: repos };
  } catch (error) {
    console.error("Failed to fetch repositories:", error);
    return { success: false, error: "Failed to load repositories." };
  }
}

/**
 * Query real GitHub telemetry logs to calculate automatic lines, commits, and contribution scores
 */
export async function syncTaskGitHubTelemetry(taskId: string, _userId?: string) {
  try {
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        repository: true,
        assignee: true,
        telemetry: true,
      },
    });

    if (!task || !task.workspaceId || !task.repositoryId || !task.repository) {
      return { success: false, error: "Task or associated GitHub repository not found." };
    }

    const { authUser } = await requireWorkspaceMember(task.workspaceId);
    const userId = authUser.uid;
    const candidateIds = await resolveCandidateUserIds(authUser);

    // Attempt to locate a connected GitHub account token for the caller or repository lead
    const account =
      (await prisma.gitHubAccount.findFirst({
        where: { userId: { in: candidateIds } },
      })) ||
      (await prisma.gitHubAccount.findFirst({
        where: { username: task.repository.owner },
      }));

    if (!account) {
      return { success: false, error: "No connected GitHub OAuth account found to query repository telemetry." };
    }

    const token = decrypt(account.accessToken);
    if (token.startsWith("gho_mockToken")) {
      return { success: false, error: "Mock GitHub token detected. Please reconnect your GitHub account." };
    }

    const octokit = getOctokit(token);
    const commitSearch = await octokit.rest.search.commits({
      q: `repo:${task.repository.owner}/${task.repository.name} ${task.title}`,
    });
    const commitCount = commitSearch.data.total_count || 0;

    const prSearch = await octokit.rest.search.issuesAndPullRequests({
      q: `repo:${task.repository.owner}/${task.repository.name} type:pr ${task.title}`,
    });
    const pullRequestCount = prSearch.data.total_count || 0;

    let linesChanged = 0;
    if (commitSearch.data.items && commitSearch.data.items.length > 0) {
      const topCommit = commitSearch.data.items[0];
      const commitDetails = await octokit.rest.repos.getCommit({
        owner: task.repository.owner,
        repo: task.repository.name,
        ref: topCommit.sha,
      });
      linesChanged = (commitDetails.data.stats?.additions || 0) + (commitDetails.data.stats?.deletions || 0);
    }

    // Mathematical Contribution Score Formula
    const contributionScore = parseFloat(
      (commitCount * 15.5 + pullRequestCount * 25.0 + linesChanged * 0.12).toFixed(1)
    );

    // Upsert telemetry record
    const telemetry = await prisma.taskTelemetry.upsert({
      where: { id: task.telemetry[0]?.id || "non-existent" },
      update: {
        commitCount,
        pullRequestCount,
        linesChanged,
        contributionScore,
        syncedAt: new Date(),
      },
      create: {
        taskId,
        commitCount,
        pullRequestCount,
        linesChanged,
        contributionScore,
      },
    });

    // Log the sync activity
    await prisma.taskActivity.create({
      data: {
        taskId,
        userId,
        actionType: "github_link",
        metadata: `Synced telemetry: ${commitCount} commits, ${pullRequestCount} PRs. Score: ${contributionScore}`,
      },
    });

    return { success: true, telemetry };
  } catch (error) {
    console.error("Failed to sync GitHub task telemetry:", error);
    return { success: false, error: "Telemetry sync failed." };
  }
}
