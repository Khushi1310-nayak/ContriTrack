import { createHash } from "node:crypto";
import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { escapeHtml } from "@/lib/security";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 12_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS = 3;
const submissionsByIp = new Map<string, { count: number; resetAt: number }>();

const FeedbackSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  category: z.enum(["idea", "bug", "usability", "other"]),
  message: z.string().trim().min(15).max(4_000),
  website: z.string().max(200).optional(),
});

function consumeSubmission(ip: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const key = createHash("sha256").update(ip).digest("hex");
  const current = submissionsByIp.get(key);

  if (!current || now >= current.resetAt) {
    submissionsByIp.set(key, { count: 1, resetAt: now + WINDOW_MS });
    if (submissionsByIp.size > 5_000) {
      for (const [entryKey, value] of submissionsByIp) {
        if (now >= value.resetAt) submissionsByIp.delete(entryKey);
      }
    }
    return { allowed: true, retryAfter: 0 };
  }

  if (current.count >= MAX_SUBMISSIONS) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
  }

  current.count += 1;
  return { allowed: true, retryAfter: 0 };
}

export async function POST(request: NextRequest) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Your message is too large." }, { status: 413 });
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Unsupported request format." }, { status: 415 });
  }

  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rate = consumeSubmission(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "You have sent several messages recently. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } }
    );
  }

  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Your message is too large." }, { status: 413 });
    }

    const parsedJson: unknown = JSON.parse(rawBody);
    const parsed = FeedbackSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your name, email, category, and message, then try again." },
        { status: 400 }
      );
    }

    // Quietly accept the submission while discarding automated honeypot traffic.
    if (parsed.data.website) {
      return NextResponse.json({ success: true });
    }

    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASS;
    if (!user || !password) {
      console.error("Feedback email is unavailable because SMTP credentials are not configured.");
      return NextResponse.json({ error: "Feedback is temporarily unavailable. Please try again later." }, { status: 503 });
    }

    const port = Number.parseInt(process.env.SMTP_PORT || "465", 10);
    const categoryLabels = {
      idea: "A new idea",
      bug: "A bug report",
      usability: "A usability note",
      other: "Something else",
    } as const;
    const { name, email, category, message } = parsed.data;
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user, pass: password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || user,
      to: process.env.FEEDBACK_INBOX || "khushinayak127@gmail.com",
      replyTo: { name, address: email },
      subject: `[ContriTrack feedback] ${categoryLabels[category]}`,
      text: `From: ${name} <${email}>\nCategory: ${categoryLabels[category]}\n\n${message}`,
      html: `<div style="margin:0;background:#12131e;padding:32px;font-family:Arial,sans-serif;color:#f5f2f4"><div style="max-width:640px;margin:auto;padding:32px;border:1px solid rgba(242,193,163,.22);border-radius:20px;background:#1b1c2b"><p style="margin:0 0 8px;color:#f2c1a3;font-size:12px;letter-spacing:2px;text-transform:uppercase">ContriTrack feedback</p><h1 style="margin:0 0 24px;font-size:24px;font-weight:500">${categoryLabels[category]}</h1><p style="margin:0 0 8px;color:#a39bb0;font-size:13px">From ${safeName} &lt;${safeEmail}&gt;</p><div style="margin-top:24px;padding:20px;border-radius:14px;background:#12131e;color:#f3f4f6;font-size:15px;line-height:1.7">${safeMessage}</div></div></div>`,
    });

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Please send a valid feedback message." }, { status: 400 });
    }
    const mailError = error as Error & {
      code?: string;
      command?: string;
      responseCode?: number;
    };
    console.error("Feedback email delivery failed.", {
      name: mailError?.name || "Unknown error",
      code: mailError?.code,
      command: mailError?.command,
      responseCode: mailError?.responseCode,
    });
    return NextResponse.json({ error: "We could not send your message just now. Please try again shortly." }, { status: 502 });
  }
}
