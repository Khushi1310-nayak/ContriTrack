// lib/email.ts
// Transactional email via the configured SMTP transporter (settings-actions
// and payment activation share this). All sends are best-effort: callers
// fire-and-forget so a mail failure never blocks signup or payment.

import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";
import { escapeHtml } from "@/lib/security";
import { isTestEmail } from "@/lib/test-email";

const FOUNDER_EMAIL = process.env.FOUNDER_NOTIFICATION_EMAIL || "khushinayak127@gmail.com";

/**
 * Resolves a user's email from any known ID shape (current User.id,
 * legacy Firebase UID stored on the profile, or profile email).
 * Used by cron/payment flows that only have a stored userId.
 */
export async function resolveUserEmailByAnyId(userId: string): Promise<string | null> {
  const byId = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (byId?.email) return byId.email;
  const profile = await prisma.userProfile.findUnique({ where: { userId }, select: { email: true } });
  if (profile?.email) return profile.email;
  return null;
}

function getTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = parseInt(process.env.SMTP_PORT || "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    console.warn("SMTP credentials not configured. Email dispatch skipped.");
    return null;
  }
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
}

function fromAddress() {
  return `"ContriTrack" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`;
}

function wrapEmail(title: string, bodyHtml: string) {
  return `
  <div style="background-color:#09090b;padding:40px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;text-align:center;color:#ffffff;">
    <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#141523;border:1px solid rgba(255,255,255,0.08);border-radius:24px;padding:40px;">
      <tr><td align="center" style="padding-bottom:20px;">
        <span style="font-size:24px;font-family:Georgia,serif;color:#F2C1A3;font-weight:300;letter-spacing:2px;">CONTRITRACK</span>
      </td></tr>
      <tr><td align="center" style="padding-bottom:24px;border-bottom:1px solid rgba(255,255,255,0.05);">
        <h1 style="color:#ffffff;font-size:20px;font-weight:300;margin:0;font-family:Georgia,serif;">${escapeHtml(title)}</h1>
      </td></tr>
      <tr><td style="padding-top:24px;text-align:left;">${bodyHtml}</td></tr>
      <tr><td style="border-top:1px solid rgba(255,255,255,0.05);padding-top:20px;text-align:center;">
        <span style="font-size:10px;color:#857C91;font-family:monospace;">Automated email from ContriTrack · ${escapeHtml(process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.contritrack.app")}</span>
      </td></tr>
    </table>
  </div>`;
}

function detailRows(rows: Array<[string, string]>) {
  return rows
    .map(
      ([label, value]) => `
      <div style="background-color:#0b0c16;border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:12px 16px;margin-bottom:10px;">
        <span style="font-size:10px;font-family:monospace;text-transform:uppercase;color:#857C91;letter-spacing:1px;">${escapeHtml(label)}</span>
        <div style="font-size:15px;color:#ffffff;margin-top:4px;">${escapeHtml(value || "—")}</div>
      </div>`
    )
    .join("");
}

/**
 * Pings the founder when a brand-new account is created.
 * Guard rails: skips test emails, and only sends when the DB row was
 * created in the last 15 minutes (so the endpoint can't be spammed
 * for existing accounts).
 */
export async function sendFounderNewUserNotification(details: {
  fullName: string;
  email: string;
  university?: string;
  githubUsername?: string;
}) {
  try {
    if (isTestEmail(details.email)) return { success: true, skipped: true as const };

    const user = await prisma.user.findUnique({ where: { email: details.email } });
    if (!user) return { success: false, skipped: true as const };
    const ageMs = Date.now() - user.createdAt.getTime();
    if (ageMs > 15 * 60 * 1000 || ageMs < 0) return { success: true, skipped: true as const };

    const transporter = getTransporter();
    if (!transporter) return { success: false, error: "SMTP not configured" };

    const info = await transporter.sendMail({
      from: fromAddress(),
      to: FOUNDER_EMAIL,
      subject: `New ContriTrack signup: ${details.fullName} (${details.email})`,
      html: wrapEmail(
        "New user joined ContriTrack",
        detailRows([
          ["Name", details.fullName],
          ["Email", details.email],
          ["University", details.university || ""],
          ["GitHub username", details.githubUsername || ""],
          ["Signed up", new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })],
        ]) +
          `<p style="font-size:13px;line-height:1.6;color:#857C91;margin:16px 0 0 0;">They just created their account (profile saved, verification status in Firebase). Say hello within a day or two while it's fresh.</p>`
      ),
    });
    console.log("Founder signup notification dispatched:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn("Founder signup notification failed:", error);
    return { success: false, error: (error as Error).message || "send failed" };
  }
}

export interface PlanPurchaseEmailDetails {
  buyerEmail: string;
  buyerName: string;
  workspaceName: string;
  planType: string;
  amountPaise: number;
  currency: string;
  periodStart: Date;
  periodEnd: Date;
  isTestPurchase: boolean;
  renewed: boolean;
}

function formatAmount(amountPaise: number, currency: string) {
  const value = (amountPaise / 100).toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === "INR" ? `₹${value}` : `$${value}`;
}

function formatDate(d: Date) {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * After a paid plan activates: confirmation + renewal terms to the buyer,
 * and a sales ping to the founder. Best-effort — never throws.
 */
export async function sendPlanPurchaseEmails(details: PlanPurchaseEmailDetails) {
  const results = { buyer: false, founder: false };
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("SMTP not configured; plan purchase emails skipped.");
    return results;
  }

  const amount = formatAmount(details.amountPaise, details.currency);
  const planLabel = details.planType;
  const validUntil = formatDate(details.periodEnd);

  try {
    await transporter.sendMail({
      from: fromAddress(),
      to: details.buyerEmail,
      subject: `Your ContriTrack ${planLabel} plan is active — valid until ${validUntil}`,
      html: wrapEmail(
        `${planLabel} plan activated`,
        `<p style="font-size:14px;line-height:1.6;color:#d1d5db;margin:0 0 16px 0;">
           Thanks ${escapeHtml(details.buyerName.split(" ")[0])} — payment of <strong>${escapeHtml(amount)}</strong> activated the
           <strong>${escapeHtml(planLabel)}</strong> plan for <strong>"${escapeHtml(details.workspaceName)}"</strong>.
         </p>` +
          detailRows([
            ["Valid from", formatDate(details.periodStart)],
            ["Valid until", validUntil],
            ["Billing period", "6 months (one semester) — not monthly"],
          ]) +
          `<p style="font-size:13px;line-height:1.7;color:#857C91;margin:10px 0 0 0;">
             <strong style="color:#ffffff;">How renewal works:</strong> ContriTrack plans are never auto-charged.
             Renew anytime from the Upgrade page before ${escapeHtml(validUntil)} — renewing early simply extends your
             plan from its current expiry, so no paid days are lost. We'll email you 7 days and 1 day before expiry,
             and every plan includes a 7-day grace period after expiry with limits kept. After grace, the workspace
             returns to the Free plan and your data is kept.
           </p>`
      ),
    });
    results.buyer = true;
  } catch (error) {
    console.warn("Buyer plan confirmation email failed:", error);
  }

  try {
    await transporter.sendMail({
      from: fromAddress(),
      to: FOUNDER_EMAIL,
      subject: `ContriTrack payment: ${planLabel} plan — ${amount}${details.isTestPurchase ? " (TEST)" : ""}`,
      html: wrapEmail(
        "New plan purchase",
        detailRows([
          ["Plan", `${planLabel}${details.renewed ? " (renewal)" : ""}${details.isTestPurchase ? " — TEST purchase" : ""}`],
          ["Amount", amount],
          ["Workspace", details.workspaceName],
          ["Buyer", `${details.buyerName} <${details.buyerEmail}>`],
          ["Valid until", validUntil],
        ])
      ),
    });
    results.founder = true;
  } catch (error) {
    console.warn("Founder purchase notification failed:", error);
  }

  return results;
}

export type PlanExpiryReminderKind = "7d" | "1d" | "expired" | "grace_last";

export interface PlanExpiryReminderDetails {
  toEmail: string;
  workspaceName: string;
  planType: string;
  periodEnd: Date;
  graceEnd: Date;
  kind: PlanExpiryReminderKind;
}

const REMINDER_COPY: Record<PlanExpiryReminderKind, { subject: (p: string, d: string) => string; lead: (p: string, d: string, g: string) => string }> = {
  "7d": {
    subject: (p, d) => `Your ContriTrack ${p} plan renews in 7 days (${d})`,
    lead: (p, d) => `Your <strong>${p}</strong> plan for this workspace runs until <strong>${d}</strong> — that's 7 days from now. Renew anytime before then to keep your ${p} limits uninterrupted.`,
  },
  "1d": {
    subject: (p, d) => `Tomorrow: your ContriTrack ${p} plan expires (${d})`,
    lead: (p, d) => `Your <strong>${p}</strong> plan expires tomorrow, <strong>${d}</strong>. Renew today and it simply extends — no paid days lost.`,
  },
  expired: {
    subject: (p, d) => `Your ContriTrack ${p} plan has expired — grace period until ${d}`,
    lead: (p, d) => `Your <strong>${p}</strong> plan has expired, but you're in a <strong>7-day grace period until ${d}</strong>: your plan limits stay active while you renew. Renew before then to avoid dropping to the Free plan.`,
  },
  grace_last: {
    subject: (p, d) => `Last day of grace: renew your ContriTrack ${p} plan today`,
    lead: (p, d) => `Tomorrow your grace period ends and this workspace returns to the <strong>Free plan</strong> limits. Renew today (<strong>${d}</strong>) to keep everything uninterrupted — your data is kept either way.`,
  },
};

/**
 * Sends one plan-expiry lifecycle email to a workspace owner.
 * Kinds: 7 days before expiry, 1 day before, on expiry (grace starts),
 * and the last grace day. Best-effort — never throws.
 */
export async function sendPlanExpiryReminder(details: PlanExpiryReminderDetails) {
  try {
    const transporter = getTransporter();
    if (!transporter) return { success: false, error: "SMTP not configured" };

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.contritrack.app";
    const copy = REMINDER_COPY[details.kind];
    const endStr = formatDate(details.periodEnd);
    const graceStr = formatDate(details.graceEnd);
    const leadDate = details.kind === "grace_last" || details.kind === "expired" ? graceStr : endStr;

    const info = await transporter.sendMail({
      from: fromAddress(),
      to: details.toEmail,
      subject: copy.subject(details.planType, leadDate),
      html: wrapEmail(
        "Plan expiry reminder",
        `<p style="font-size:14px;line-height:1.7;color:#d1d5db;margin:0 0 16px 0;">
           ${copy.lead(details.planType, details.kind === "expired" || details.kind === "grace_last" ? graceStr : endStr, graceStr)}
         </p>` +
          detailRows([
            ["Workspace", details.workspaceName],
            ["Plan", details.planType],
            ["Current period ends", endStr],
            ["Grace period ends", graceStr],
          ]) +
          `<p style="font-size:13px;line-height:1.7;color:#857C91;margin:14px 0 0 0;">
             Plans are billed per semester (6 months) and never auto-charged — renewing is one payment on the Upgrade page.
             Renewing during grace extends your plan from its original expiry date.
           </p>
           <div style="text-align:center;margin-top:22px;">
             <a href="${escapeHtml(appUrl)}/upgrade" style="background-color:#F2C1A3;color:#12131e;padding:12px 28px;border-radius:30px;font-size:13px;font-weight:bold;text-decoration:none;display:inline-block;">Renew your plan</a>
           </div>`
      ),
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.warn("Plan expiry reminder email failed:", error);
    return { success: false, error: (error as Error).message || "send failed" };
  }
}
