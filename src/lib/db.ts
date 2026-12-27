import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

/**
 * Serverless-safe pooling: cap connections per instance (Vercel functions
 * are short-lived and numerous — uncapped clients exhaust Postgres).
 * Only appends `connection_limit` when the URL doesn't already specify
 * one (e.g. Supabase pooler URLs manage this themselves).
 */
function pooledDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", "5");
    }
    if (!url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "20");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

const pooledUrl = pooledDatabaseUrl();

export const prisma =
  global.prisma || new PrismaClient(pooledUrl ? { datasources: { db: { url: pooledUrl } } } : undefined);

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}
