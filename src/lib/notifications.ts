// lib/notifications.ts
// Internal notification dispatch (DB persistence + Web Push + email alert).
// Deliberately NOT a "use server" module: these helpers must only be
// callable from trusted server code, never as public server actions.

import { prisma } from "@/lib/db";
import webpush from "web-push";
import nodemailer from "nodemailer";
import { escapeHtml } from "@/lib/security";
import { after } from "next/server";

// Configure SMTP dynamic transporter with no hardcoded fallback keys
function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    if (process.env.NODE_ENV === "production") {
      console.error("SMTP credentials not configured (SMTP_USER/SMTP_PASS missing) — email dispatch will fail.");
      return {
        sendMail: async (_options: nodemailer.SendMailOptions) => {
          throw new Error("SMTP not configured: SMTP_USER/SMTP_PASS missing.");
        },
      };
    }
    console.warn("SMTP credentials not configured in .env. Falling back to mock console transport.");
    return {
      sendMail: async (options: nodemailer.SendMailOptions) => {
        console.log("=== MOCK EMAIL DISPATCH ===");
        console.log(`From: ${options.from}`);
        console.log(`To: ${options.to}`);
        console.log(`Subject: ${options.subject}`);
        console.log("HTML Content preview:", typeof options.html === "string" ? options.html.substring(0, 250) : "[Non-string HTML Content]");
        console.log("===========================");
        return { messageId: "mock-message-id-" + Date.now() };
      }
    };
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

// Reusable email alert helper with premium visual styling
export async function sendWorkspaceEmailAlert(
  userEmail: string,
  fullName: string,
  title: string,
  message: string,
  type: string
) {
  try {
    const transporter = getTransporter();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.contritrack.app";

    const mailOptions = {
      from: `"ContriTrack Observatory" <${process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@contritrack.app"}>`,
      to: userEmail,
      subject: `🔔 ContriTrack Notification: ${title}`,
      html: `
        <div style="background-color: #09090b; padding: 40px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #ffffff;">
          <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #141523; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 24px; padding: 40px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); margin: 0 auto;">
            <tr>
              <td align="center" style="padding-bottom: 20px;">
                <span style="font-size: 24px; font-family: Georgia, serif; color: #F2C1A3; font-weight: 300; letter-spacing: 2px;">CONTRITRACK</span>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-bottom: 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.05);">
                <h1 style="color: #ffffff; font-size: 20px; font-weight: 300; margin: 0; font-family: Georgia, serif;">Notification Dispatch</h1>
              </td>
            </tr>
            <tr>
              <td style="padding-top: 30px; padding-bottom: 30px; text-align: left;">
                <p style="font-size: 14px; line-height: 1.6; color: #857C91; margin: 0 0 16px 0;">
                  Greetings ${escapeHtml(fullName)},
                </p>
                <p style="font-size: 15px; line-height: 1.6; color: #ffffff; margin: 0 0 16px 0;">
                  <strong>${escapeHtml(title)}</strong>
                </p>
                <p style="font-size: 14px; line-height: 1.6; color: #d1d5db; margin: 0 0 24px 0;">
                  ${escapeHtml(message)}
                </p>
                <div style="background-color: #0b0c16; border: 1px solid rgba(242, 193, 163, 0.1); border-radius: 12px; padding: 15px; font-size: 12px; color: #CD9FA0;">
                  <strong>Notification Type:</strong> ${escapeHtml(type.toUpperCase())}<br/>
                  <strong>Logged at:</strong> ${escapeHtml(new Date().toLocaleString())}
                </div>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-bottom: 30px;">
                <a href="${escapeHtml(appUrl)}/dashboard" style="background-color: #F2C1A3; color: #12131e; padding: 12px 30px; border-radius: 30px; font-size: 13px; font-weight: bold; text-decoration: none; display: inline-block;">
                  Open Dashboard
                </a>
              </td>
            </tr>
            <tr>
              <td style="border-top: 1px solid rgba(255, 255, 255, 0.05); padding-top: 20px; text-align: center;">
                <span style="font-size: 10px; color: #857C91; font-family: monospace;">This is an automated operational email alert from ContriTrack. You can adjust your preferences in Workspace Settings.</span>
              </td>
            </tr>
          </table>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error("Failed to send workspace email alert:", error);
    return { success: false, error: error instanceof Error ? error.message : "Failed to dispatch email." };
  }
}

// Initialize VAPID details for secure Web Push
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:khushinayak127@gmail.com";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

/**
 * Create a persistent notification and trigger background web push notifications
 */
export async function createNotification(data: {
  workspaceId: string;
  senderId?: string;
  receiverId: string;
  type: string; // "task" | "github" | "meeting" | "system" | "invite" | "mention" | "report"
  title: string;
  message: string;
  priority: string; // "low" | "medium" | "high" | "urgent"
  actionUrl?: string;
}) {
  try {
    // 1. Permanently persist in the database
    const notification = await prisma.notification.create({
      data: {
        workspaceId: data.workspaceId,
        senderId: data.senderId || null,
        receiverId: data.receiverId,
        type: data.type,
        title: data.title,
        message: data.message,
        priority: data.priority,
        actionUrl: data.actionUrl || null
      }
    });

    // 2. Query user preferences to check if browser pushes are authorized
    const prefs = await prisma.notificationPreference.findUnique({
      where: { userId: data.receiverId }
    });

    // Default to true if preferences do not exist yet
    const browserEnabled = prefs ? prefs.browserEnabled : true;
    const isMeetingAlertAllowed = data.type === "meeting" ? (prefs ? prefs.meetingAlerts : true) : true;
    const isTaskAlertAllowed = data.type === "task" ? (prefs ? prefs.taskAlerts : true) : true;
    const isTeammateMentionAllowed = data.type === "mention" ? (prefs ? prefs.teammateMentions : true) : true;

    if (browserEnabled && isMeetingAlertAllowed && isTaskAlertAllowed && isTeammateMentionAllowed) {
      // 3. Retrieve registered push subscriptions for this user
      const subscriptions = await prisma.pushSubscriptionModel.findMany({
        where: { userId: data.receiverId }
      });

      // 4. Securely dispatch Web Push payload to active endpoints
      if (subscriptions.length > 0 && vapidPublicKey && vapidPrivateKey) {
        const payload = JSON.stringify({
          title: data.title,
          body: data.message,
          icon: "/favicon.ico",
          badge: "/favicon.ico",
          data: {
            url: data.actionUrl || "/dashboard",
            notificationId: notification.id
          }
        });

        const pushPromises = subscriptions.map(async (sub) => {
          try {
            const pushSubscription = {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth
              }
            };
            await webpush.sendNotification(pushSubscription, payload);
          } catch (err) {
            // Remove subscription from database if expired or unauthorized
            const status = err && typeof err === "object" && "statusCode" in err ? (err as { statusCode?: number }).statusCode : undefined;
            if (status === 410 || status === 404) {
              await prisma.pushSubscriptionModel.delete({
                where: { id: sub.id }
              });
            }
          }
        });

        await Promise.all(pushPromises);
      }
    }

    // 5. Query user preferences to check if email alerts are authorized
    const emailEnabled = prefs ? prefs.emailEnabled : true;
    if (emailEnabled) {
      let receiverEmail: string | null = null;
      let receiverName = "Teammate";

      const receiverUser = await prisma.user.findUnique({
        where: { id: data.receiverId }
      });
      if (receiverUser && receiverUser.email) {
        receiverEmail = receiverUser.email;
        receiverName = receiverUser.fullName || receiverName;
      } else {
        const receiverProfile = await prisma.userProfile.findFirst({
          where: { OR: [{ userId: data.receiverId }, { email: data.receiverId }] }
        });
        if (receiverProfile && receiverProfile.email) {
          receiverEmail = receiverProfile.email;
          receiverName = receiverProfile.fullName || receiverName;
        }
      }

      if (receiverEmail) {
        // after(): Vercel freezes the function on response — a bare
        // fire-and-forget promise would be dropped before the mail sends.
        after(() =>
          sendWorkspaceEmailAlert(receiverEmail, receiverName, data.title, data.message, data.type)
            .catch((err) => console.error("Async email alert send failed:", err))
        );
      }
    }

    return { success: true, notification };
  } catch (error) {
    console.error("Error in createNotification server action:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
