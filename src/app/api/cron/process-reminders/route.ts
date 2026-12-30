import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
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

async function handleProcessReminders(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  try {
    await processUpcomingReminders(true);
    return NextResponse.json({ success: true, processedAt: new Date().toISOString() });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ success: false, error: err.message || String(error) }, { status: 500 });
  }
}

// Vercel Cron invokes GET (with the CRON_SECRET bearer attached automatically).
export async function GET(request: NextRequest) {
  return handleProcessReminders(request);
}

export async function POST(request: NextRequest) {
  return handleProcessReminders(request);
}
