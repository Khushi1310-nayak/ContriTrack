"use server";

import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { requireAuthenticatedUser, resolveCandidateUserIds, requireWorkspaceMember } from "@/lib/server-auth";
import { escapeHtml } from "@/lib/security";
import { createNotification } from "@/lib/notifications";
import { processUpcomingReminders } from "@/lib/reminder-worker";
import { after } from "next/server";



// Parse and notify teammate mentions
export async function parseAndNotifyMentions(
  content: string,
  workspaceId: string,
  senderId: string,
  senderName: string,
  actionUrl: string,
  sourceContext: string
) {
  try {
    // Anti-forgery: only the authenticated sender themselves (and workspace
    // members) may trigger mention notifications in their name.
    const authUser = await requireAuthenticatedUser();
    if (senderId && senderId !== authUser.uid) return;
    await requireWorkspaceMember(workspaceId);

    const matches = content.match(/@(\w+)/g);
    if (!matches) return;

    const usernames = Array.from(new Set(matches.map(m => m.substring(1))));

    for (const username of usernames) {
      const profile = await prisma.userProfile.findFirst({
        where: {
          OR: [
            { displayName: { equals: username, mode: "insensitive" } },
            { githubUsername: { equals: username, mode: "insensitive" } },
            { fullName: { equals: username, mode: "insensitive" } }
          ]
        }
      });

      let resolvedUserId: string | null = null;

      if (profile) {
        resolvedUserId = profile.userId;
      } else {
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { fullName: { equals: username, mode: "insensitive" } },
              { displayName: { equals: username, mode: "insensitive" } }
            ]
          }
        });
        if (user) {
          resolvedUserId = user.id;
        }
      }

      if (resolvedUserId && resolvedUserId !== senderId) {
        await createNotification({
          workspaceId,
          senderId,
          receiverId: resolvedUserId,
          type: "mention",
          title: `💬 Mentioned in ${sourceContext}`,
          message: `${senderName} mentioned you: "${content.substring(0, 60)}..."`,
          priority: "high",
          actionUrl
        });
      }
    }
  } catch (error) {
    console.error("Failed parsing mentions:", error);
  }
}


/**
 * Resolves all candidate user IDs (Firebase UID, PostgreSQL UUID, and email) for notification queries
 */
async function resolveUserCandidateIds(userId: string): Promise<string[]> {
  const ids: string[] = [userId];

  try {
    const profile = await prisma.userProfile.findFirst({
      where: {
        OR: [{ userId }, { email: userId }]
      },
      select: { userId: true, email: true }
    });

    if (profile) {
      if (profile.userId) ids.push(profile.userId);
      if (profile.email) ids.push(profile.email);

      const userByEmail = await prisma.user.findUnique({
        where: { email: profile.email },
        select: { id: true }
      });
      if (userByEmail) ids.push(userByEmail.id);
    }

    const directUser = await prisma.user.findFirst({
      where: {
        OR: [{ id: userId }, { email: userId }]
      },
      select: { id: true, email: true }
    });

    if (directUser) {
      ids.push(directUser.id);
      ids.push(directUser.email);
    }
  } catch (err) {
    console.error("Error resolving user candidate IDs:", err);
  }

  return Array.from(new Set(ids)).filter(Boolean);
}

/**
 * Fetch persistent notifications for an authenticated user with filtering
 */
export async function fetchNotifications(
  _userId: string,
  filters?: {
    unreadOnly?: boolean;
    priority?: string;
    type?: string;
    limit?: number;
    workspaceId?: string;
  }
) {
  try {
    const authUser = await requireAuthenticatedUser();
    // Opportunistic reminder sweep: the inbox polls regularly, so due
    // meeting reminders fire within a minute of any member being active —
    // no dependence on cron frequency alone. Throttled inside the worker.
    after(() => processUpcomingReminders().catch((err) => console.warn("Opportunistic reminder sweep failed:", err)));
    const candidateIds = await resolveCandidateUserIds(authUser);
    const where: Prisma.NotificationWhereInput = {
      receiverId: { in: candidateIds }
    };

    if (filters?.unreadOnly) {
      where.isRead = false;
    }
    if (filters?.priority && filters.priority !== "all") {
      where.priority = filters.priority;
    }
    if (filters?.type && filters.type !== "all") {
      where.type = filters.type;
    }
    if (filters?.workspaceId) {
      where.workspaceId = filters.workspaceId;
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: filters?.limit || 50,
      include: {
        replies: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    return { success: true, notifications };
  } catch (error) {
    console.error("Error in fetchNotifications server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Mark a single notification as read
 */
export async function markNotificationRead(id: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing || !candidateIds.includes(existing.receiverId)) {
      return { success: false, error: "Forbidden: Notification not found for your account." };
    }
    const notification = await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });
    return { success: true, notification };
  } catch (error) {
    console.error("Error in markNotificationRead server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Mark all notifications as read for a given user
 */
export async function markAllNotificationsRead(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    await prisma.notification.updateMany({
      where: { receiverId: { in: candidateIds }, isRead: false },
      data: { isRead: true }
    });
    return { success: true };
  } catch (error) {
    console.error("Error in markAllNotificationsRead server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Delete / archive a notification
 */
export async function deleteNotification(id: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing || !candidateIds.includes(existing.receiverId)) {
      return { success: false, error: "Forbidden: Notification not found for your account." };
    }
    await prisma.notification.delete({
      where: { id }
    });
    return { success: true };
  } catch (error) {
    console.error("Error in deleteNotification server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Delete all notifications for a user (or optionally filtered by workspace)
 */
export async function deleteAllNotifications(_userId: string, workspaceId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const where: Prisma.NotificationWhereInput = {
      receiverId: { in: candidateIds }
    };
    if (workspaceId) {
      where.workspaceId = workspaceId;
    }
    await prisma.notification.deleteMany({ where });
    return { success: true };
  } catch (error) {
    console.error("Error in deleteAllNotifications server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}


/**
 * Add a comment or reply to an interactive notification card
 */
export async function addNotificationReply(data: {
  notificationId: string;
  senderId: string;
  senderName: string;
  receiverId?: string;
  message: string;
}) {
  try {
    const authUser = await requireAuthenticatedUser();
    const candidateIds = await resolveCandidateUserIds(authUser);
    const parentNotif = await prisma.notification.findUnique({
      where: { id: data.notificationId }
    });
    if (!parentNotif || (!candidateIds.includes(parentNotif.receiverId) && !(parentNotif.senderId && candidateIds.includes(parentNotif.senderId)))) {
      return { success: false, error: "Forbidden: You cannot reply to this notification." };
    }
    const targetReceiverId = data.receiverId || parentNotif.senderId || parentNotif.receiverId || authUser.uid;

    const reply = await prisma.notificationReply.create({
      data: {
        notificationId: data.notificationId,
        senderId: authUser.uid,
        senderName: data.senderName,
        receiverId: targetReceiverId,
        message: data.message
      }
    });

    // Trigger alert back to the original receiver/sender if applicable
    return { success: true, reply };
  } catch (error) {
    console.error("Error in addNotificationReply server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Save browser push subscription credentials
 */
export async function savePushSubscription(data: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceType?: string;
}) {
  try {
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    // Check if subscription already exists to avoid duplicates
    const existing = await prisma.pushSubscriptionModel.findUnique({
      where: { endpoint: data.endpoint }
    });

    if (existing) {
      const updated = await prisma.pushSubscriptionModel.update({
        where: { endpoint: data.endpoint },
        data: {
          userId,
          deviceType: data.deviceType || "desktop"
        }
      });
      return { success: true, subscription: updated };
    }

    const subscription = await prisma.pushSubscriptionModel.create({
      data: {
        userId,
        endpoint: data.endpoint,
        p256dh: data.p256dh,
        auth: data.auth,
        deviceType: data.deviceType || "desktop"
      }
    });

    return { success: true, subscription };
  } catch (error) {
    console.error("Error in savePushSubscription server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Fetch user notification preferences
 */
export async function fetchNotificationPreferences(_userId?: string) {
  try {
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    let prefs = await prisma.notificationPreference.findUnique({
      where: { userId }
    });

    if (!prefs) {
      // Create defaults
      prefs = await prisma.notificationPreference.create({
        data: {
          userId,
          browserEnabled: true,
          mobileEnabled: true,
          emailEnabled: true,
          meetingAlerts: true,
          taskAlerts: true,
          contributionAlerts: true,
          teammateMentions: true
        }
      });
    }

    return { success: true, preferences: prefs };
  } catch (error) {
    console.error("Error in fetchNotificationPreferences server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Update user notification preferences
 */
export async function updateNotificationPreferences(
  _userId: string,
  preferences: {
    browserEnabled?: boolean;
    mobileEnabled?: boolean;
    emailEnabled?: boolean;
    meetingAlerts?: boolean;
    taskAlerts?: boolean;
    contributionAlerts?: boolean;
    teammateMentions?: boolean;
  }
) {
  try {
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    const prefs = await prisma.notificationPreference.upsert({
      where: { userId },
      update: preferences,
      create: {
        userId,
        browserEnabled: preferences.browserEnabled ?? true,
        mobileEnabled: preferences.mobileEnabled ?? true,
        emailEnabled: preferences.emailEnabled ?? true,
        meetingAlerts: preferences.meetingAlerts ?? true,
        taskAlerts: preferences.taskAlerts ?? true,
        contributionAlerts: preferences.contributionAlerts ?? true,
        teammateMentions: preferences.teammateMentions ?? true
      }
    });

    return { success: true, preferences: prefs };
  } catch (error) {
    console.error("Error in updateNotificationPreferences server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
