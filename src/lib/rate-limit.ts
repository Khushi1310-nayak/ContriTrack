import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const WINDOW_MS = 60 * 1000; // 1 minute window
const MAX_REQUESTS_PER_WINDOW = 60; // 60 requests per minute per key

/**
 * DB-backed fixed-window rate limiter.
 *
 * Previously an in-memory Map, which resets per serverless instance and
 * never evicts — limits were bypassable across lambdas. Buckets now live
 * in PostgreSQL (`RateLimitBucket`), incremented atomically with
 * INSERT ... ON CONFLICT, so the limit holds globally.
 *
 * Returns null when allowed, or a 429 NextResponse when exceeded.
 * Fails open (allows + logs) if the DB is unreachable, so a limiter
 * outage can't take down the API.
 */
/**
 * Generic DB-backed fixed-window counter. Fails open on DB errors.
 * Returns the post-increment count for the current window.
 */
export async function checkRateLimit(
  keyId: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSeconds: number; count: number }> {
  try {
    const now = Date.now();
    const windowStart = Math.floor(now / windowMs) * windowMs;
    const resetAt = new Date(windowStart + windowMs);
    const hashed = createHash("sha256").update(keyId).digest("hex");
    const bucketKey = `${hashed}:${windowMs}:${windowStart}`;

    const rows = await prisma.$queryRawUnsafe<Array<{ count: number }>>(
      `INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
       VALUES ($1, 1, $2, NOW())
       ON CONFLICT ("key") DO UPDATE SET "count" = "RateLimitBucket"."count" + 1, "updatedAt" = NOW()
       RETURNING "count"`,
      bucketKey,
      resetAt
    );

    const count = rows[0]?.count ?? 1;
    return {
      allowed: count <= maxRequests,
      retryAfterSeconds: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)),
      count,
    };
  } catch (error) {
    console.warn("DB rate limiter unavailable, failing open:", error);
    return { allowed: true, retryAfterSeconds: 0, count: 0 };
  }
}

export async function rateLimiter(keyId: string): Promise<NextResponse | null> {
  const { allowed, retryAfterSeconds: retryAfter } = await checkRateLimit(
    keyId,
    MAX_REQUESTS_PER_WINDOW,
    WINDOW_MS
  );

  if (!allowed) {
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: "Too Many Requests",
          message: "API rate limit exceeded. Please lower your request frequency.",
          quotaLimit: MAX_REQUESTS_PER_WINDOW,
          retryAfterSeconds: retryAfter,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": String(MAX_REQUESTS_PER_WINDOW),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

  return null;
}
