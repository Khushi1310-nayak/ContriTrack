import crypto from "crypto";
import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { syncRepositoryTelemetry } from "@/lib/github-service";
import { recalculateContributionAnalytics } from "@/lib/analytics-engine";

function verifyGitHubSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=") || !secret) {
    return false;
  }
  const expected = `sha256=${crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  const providedBuf = Buffer.from(signatureHeader, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  return providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Endpoint receiving live webhook requests from bridged GitHub repositories.
 * Requires a valid X-Hub-Signature-256 HMAC signature verified against the
 * repository's webhookSecret (or GITHUB_WEBHOOK_SECRET).
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-hub-signature-256");

    if (!signatureHeader) {
      return NextResponse.json({ error: "Missing X-Hub-Signature-256 header" }, { status: 401 });
    }

    let payload: { repository?: { id?: number | string }; pusher?: { name?: string } };
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const githubId = payload.repository?.id !== undefined ? String(payload.repository.id) : "";
    if (!githubId) {
      return NextResponse.json({ error: "Missing repository identity specs" }, { status: 400 });
    }

    const repository = await prisma.gitHubRepository.findUnique({
      where: { githubId },
    });

    if (!repository) {
      return NextResponse.json({ message: "Repository is not bridged inside this workspace." }, { status: 200 });
    }

    const webhookSecret = repository.webhookSecret || process.env.GITHUB_WEBHOOK_SECRET || "";
    if (!verifyGitHubSignature(rawBody, signatureHeader, webhookSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const leadCollab = await prisma.repositoryMember.findFirst({
      where: {
        repoId: repository.id,
        role: "lead",
        userId: { not: null },
      },
    });

    if (leadCollab?.userId) {
      // Heavy sync runs after the response so GitHub doesn't time out and retry.
      const pusherName = payload.pusher?.name || "contributor";
      after(async () => {
        try {
          await syncRepositoryTelemetry(repository.id, leadCollab.userId!);
          await recalculateContributionAnalytics(repository.id);
          await prisma.repositorySyncLog.create({
            data: {
              repoId: repository.id,
              status: "success",
              message: `Real-time webhook sync completed. Triggered by push event from ${pusherName}.`,
              trigger: "webhook",
            },
          });
        } catch (syncError) {
          console.error("Deferred webhook sync failed:", syncError);
          await prisma.repositorySyncLog.create({
            data: {
              repoId: repository.id,
              status: "failed",
              message: `Webhook sync failed: ${syncError instanceof Error ? syncError.message : String(syncError)}`,
              trigger: "webhook",
            },
          }).catch(() => undefined);
        }
      });
    }

    return NextResponse.json({ success: true, message: "Webhook accepted; sync scheduled." });
  } catch (error: unknown) {
    console.error("Webhook receiver processing error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
