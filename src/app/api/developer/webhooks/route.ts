import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { validateApiKey } from "@/app/actions/api-key-actions";
import { rateLimiter } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";

const SUPPORTED_WEBHOOK_EVENTS = [
  {
    event: "task.created",
    description: "Triggered whenever a teammate creates a new task or deliverable in the workspace.",
    examplePayload: {
      event: "task.created",
      workspaceId: "ws_example",
      taskId: "task_123",
      title: "Design Neural Architecture",
      priority: "high",
      creatorName: "Teammate",
      timestamp: new Date().toISOString(),
    },
  },
  {
    event: "task.completed",
    description: "Triggered whenever a task status shifts to 'completed'.",
    examplePayload: {
      event: "task.completed",
      workspaceId: "ws_example",
      taskId: "task_123",
      title: "Design Neural Architecture",
      completedBy: "Teammate",
      timestamp: new Date().toISOString(),
    },
  },
  {
    event: "fairness.threshold_alert",
    description: "Triggered when Jain's Fairness Index drops below 70% in a workspace.",
    examplePayload: {
      event: "fairness.threshold_alert",
      workspaceId: "ws_example",
      currentFairnessScore: 64,
      status: "action_recommended",
      timestamp: new Date().toISOString(),
    },
  },
  {
    event: "burnout.signal_detected",
    description: "Triggered when overtime concurrency or late night sessions exceed safety bounds.",
    examplePayload: {
      event: "burnout.signal_detected",
      workspaceId: "ws_example",
      userId: "user_456",
      stressLevel: 85,
      timestamp: new Date().toISOString(),
    },
  },
];

async function ensureWebhookTableExists() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "WebhookSubscription" (
      "id" TEXT PRIMARY KEY,
      "workspaceId" TEXT NOT NULL,
      "createdBy" TEXT NOT NULL,
      "targetUrl" TEXT NOT NULL,
      "eventType" TEXT NOT NULL,
      "active" BOOLEAN NOT NULL DEFAULT TRUE,
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );
  `);
}

function isSafeWebhookTarget(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: "Missing or invalid Bearer authentication header." },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";

    const authCheck = await validateApiKey(token, "read", ip);
    if (!authCheck.valid) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: authCheck.error || "Invalid token" },
        { status: 401 }
      );
    }

    const limitResponse = rateLimiter(token);
    if (limitResponse) return limitResponse;

    await ensureWebhookTableExists();
    const subscriptions = await prisma.$queryRawUnsafe<
      Array<{ id: string; targetUrl: string; eventType: string; active: boolean; createdAt: Date }>
    >(
      `SELECT "id", "targetUrl", "eventType", "active", "createdAt" FROM "WebhookSubscription" WHERE "workspaceId" = $1 ORDER BY "createdAt" DESC`,
      authCheck.workspaceId
    );

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      workspaceId: authCheck.workspaceId,
      availableEventStreamsCount: SUPPORTED_WEBHOOK_EVENTS.length,
      supportedEvents: SUPPORTED_WEBHOOK_EVENTS,
      subscriptions,
    });
  } catch (error: unknown) {
    console.error("Developer Webhooks API error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error", message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: "Missing or invalid Bearer authentication header." },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";

    const authCheck = await validateApiKey(token, "write", ip);
    if (!authCheck.valid) {
      return NextResponse.json(
        { success: false, error: "Unauthorized", message: authCheck.error || "Invalid token" },
        { status: 401 }
      );
    }

    const limitResponse = rateLimiter(token);
    if (limitResponse) return limitResponse;

    // Webhook subscriptions are workspace-scoped - an unbound key cannot register one.
    if (!authCheck.workspaceId) {
      return NextResponse.json(
        {
          success: false,
          error: "Workspace required",
          message: "Registering webhooks requires an API key bound to a workspace. Create one from the Developer Console with a workspace selected.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { targetUrl, eventType } = body as { targetUrl?: string; eventType?: string };

    if (!targetUrl || !eventType) {
      return NextResponse.json(
        { success: false, error: "Missing required parameters: 'targetUrl' (HTTPS) and 'eventType' are required." },
        { status: 400 }
      );
    }

    if (!isSafeWebhookTarget(targetUrl)) {
      return NextResponse.json(
        { success: false, error: "Bad Request: 'targetUrl' must be a public HTTPS endpoint." },
        { status: 400 }
      );
    }

    const validEvents = SUPPORTED_WEBHOOK_EVENTS.map((e) => e.event);
    if (!validEvents.includes(eventType)) {
      return NextResponse.json(
        { success: false, error: `Unsupported eventType. Allowed: ${validEvents.join(", ")}` },
        { status: 400 }
      );
    }

    await ensureWebhookTableExists();
    const id = crypto.randomUUID();
    await prisma.$executeRawUnsafe(
      `INSERT INTO "WebhookSubscription" ("id", "workspaceId", "createdBy", "targetUrl", "eventType", "active", "createdAt") VALUES ($1, $2, $3, $4, $5, TRUE, NOW())`,
      id,
      authCheck.workspaceId,
      authCheck.userId || "api-client",
      targetUrl,
      eventType
    );

    return NextResponse.json({
      success: true,
      subscriptionId: id,
      message: `Webhook endpoint '${targetUrl}' persisted for event stream '${eventType}'.`,
      workspaceId: authCheck.workspaceId,
      subscribedAt: new Date().toISOString(),
      activeStatus: "listening",
    });
  } catch (error: unknown) {
    console.error("Developer Webhooks POST error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error", message: (error as Error).message },
      { status: 500 }
    );
  }
}
