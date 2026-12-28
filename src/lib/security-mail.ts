// lib/security-mail.ts
// Internal security mail + audit logging. Deliberately NOT a "use server"
// module: OTP/alert helpers must only be callable from trusted server code
// (they run pre-session during 2FA, so they cannot require a session cookie).

import { prisma } from "@/lib/db";
import nodemailer from "nodemailer";
import { escapeHtml } from "@/lib/security";

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    // Production: never fake success (OTP callers would lie to users).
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
        console.log(`To: ${options.to}`);
        console.log(`Subject: ${options.subject}`);
        return { messageId: "mock-message-id-" + Date.now() };
      },
    };
  }
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
}

/**
 * Helper to log user security audits and AAA logs
 */
export async function recordUserActivityLog(
  userId: string,
  activityType: string,
  metadata?: {
    ipAddress?: string;
    device?: string;
    browser?: string;
    location?: string;
  }
) {
  try {
    await prisma.userActivity.create({
      data: {
        userId,
        activityType,
        ipAddress: metadata?.ipAddress || "127.0.0.1",
        device: metadata?.device || "desktop",
        browser: metadata?.browser || "Chrome",
        location: metadata?.location || "Local LAN"
      }
    });
  } catch (err) {
    console.error("Activity audit log deferred:", err);
  }
}


/**
 * 10. SMTP Nodemailer Secure Transporter triggers
 */
export async function sendSuspiciousLoginAlertEmail(
  userEmail: string,
  fullName: string,
  details: { ip: string; browser: string; device: string }
) {
  try {
    const transporter = getTransporter();
    const mailOptions = {
      from: `"ContriTrack AAA Security" <${process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@contritrack.app"}>`,
      to: userEmail,
      subject: "⚠️ Suspicious Login Alert - ContriTrack Observatory",
      html: `
        <div style="background-color: #12131e; color: #ffffff; padding: 30px; font-family: serif; border: 1px solid #F2C1A3; border-radius: 12px; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #F2C1A3; font-weight: normal; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 10px;">Security Alert Notification</h2>
          <p>Hello ${escapeHtml(fullName)},</p>
          <p>We detected an active connection to your ContriTrack account from a new location or unrecognized browser session:</p>
          <div style="background-color: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255,255,255,0.05); padding: 15px; border-radius: 8px; font-family: monospace; font-size: 13px; color: #CD9FA0; margin: 20px 0;">
            <strong>IP Address:</strong> ${escapeHtml(details.ip)}<br/>
            <strong>Browser Agent:</strong> ${escapeHtml(details.browser)}<br/>
            <strong>Device Scope:</strong> ${escapeHtml(details.device)}<br/>
            <strong>Timestamp:</strong> ${escapeHtml(new Date().toUTCString())}
          </div>
          <p>If this was you, no action is required. If this was unrecognized, please immediately open your Workspace Settings panel to **Revoke Sessions** and reset your password.</p>
          <p style="font-size: 11px; color: #857C91; margin-top: 30px;">This is an automated system audit. Do not reply directly to this mail.</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error("Nodemailer transporter error:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function sendOTPVerificationEmail(
  userEmail: string,
  fullName: string,
  otpCode: string
) {
  try {
    const transporter = getTransporter();
    const mailOptions = {
      from: `"ContriTrack Security" <${process.env.SMTP_FROM || process.env.SMTP_USER || "noreply@contritrack.app"}>`,
      to: userEmail,
      subject: "🔒 Your ContriTrack Verification Code",
      html: `
        <div style="background-color: #12131e; color: #ffffff; padding: 30px; font-family: serif; border: 1px solid #F2C1A3; border-radius: 12px; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #F2C1A3; font-weight: normal; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 10px;">Security Verification</h2>
          <p>Hello ${escapeHtml(fullName)},</p>
          <p>You have requested a One-Time Password (OTP) to verify your handset or update your security credentials in ContriTrack.</p>
          <div style="background-color: rgba(255, 255, 255, 0.02); border: 1px solid rgba(255,255,255,0.05); padding: 25px; border-radius: 8px; text-align: center; margin: 30px 0;">
            <p style="font-size: 14px; color: #857C91; margin-top: 0;">YOUR VERIFICATION CODE</p>
            <h1 style="font-family: monospace; font-size: 42px; color: #F8CCAA; margin: 10px 0; letter-spacing: 5px;">${escapeHtml(otpCode)}</h1>
            <p style="font-size: 12px; color: #857C91; margin-bottom: 0;">This code expires in 10 minutes.</p>
          </div>
          <p>If you did not request this code, please ignore this email.</p>
          <p style="font-size: 11px; color: #857C91; margin-top: 30px;">This is an automated security message. Do not reply directly to this mail.</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error("Nodemailer transporter error:", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
