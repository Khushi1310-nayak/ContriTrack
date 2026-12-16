// lib/webhook-dispatcher.ts
// Delivers workspace webhook events to registered subscription endpoints.
// Subscriptions live in the runtime-created "WebhookSubscription" table
// (see /api/developer/webhooks).

import crypto from "crypto";
import { prisma } from "@/lib/db";

const WEBHOOK_TIMEOUT_MS = 5000;

interface WebhookSubscriptionRow {
  id: string;
  targetUrl: string;
}

/**
 * Sends a signed POST payload to every active subscription of a workspace
 * matching the event type. Fire-and-forget safe: never throws.
 */
export async function dispatchWebhookEvent(
  workspaceId: string | null | undefined,
  eventType: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (!workspaceId) return;
  try {
    const subscriptions = await prisma.$queryRawUnsafe<WebhookSubscriptionRow[]>(
      `SELECT "id", "targetUrl" FROM "WebhookSubscription"
       WHERE "workspaceId" = $1 AND "eventType" = $2 AND "active" = TRUE`,
      workspaceId,
      eventType
    );
    if (subscriptions.length === 0) return;

    const body = JSON.stringify({
      event: eventType,
      workspaceId,
      timestamp: new Date().toISOString(),
      data: payload,
    });

    const secret = process.env.WEBHOOK_SIGNING_SECRET || process.env.ENCRYPTION_KEY || "";
    const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");

    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          const res = await fetch(sub.targetUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-ContriTrack-Event": eventType,
              "X-ContriTrack-Signature-256": `sha256=${signature}`,
            },
            body,
            signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
          });
          if (!res.ok) {
            console.warn(`Webhook ${sub.id} delivery failed with HTTP ${res.status}`);
          }
        } catch (err) {
          console.warn(`Webhook ${sub.id} delivery error:`, (err as Error).message);
        }
      })
    );
  } catch (error) {
    // Table may not exist yet, or the database is unreachable - never break
    // the calling flow because of webhook delivery.
    console.warn("Webhook dispatch skipped:", (error as Error).message);
  }
}
