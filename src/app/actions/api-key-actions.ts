"use server";

import { prisma } from "@/lib/db";
import crypto from "crypto";
import { requireAuthenticatedUser, requireWorkspaceMember } from "@/lib/server-auth";
import { getEffectiveWorkspacePlan, WORKSPACE_PLANS } from "@/lib/workspace-plans";

// Secure helper to ensure the ApiKey table is dynamically initialized in PostgreSQL
async function ensureApiKeyTableExists() {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ApiKey" (
        "id" TEXT PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "workspaceId" TEXT,
        "name" TEXT NOT NULL,
        "hashedKey" TEXT UNIQUE NOT NULL,
        "previewKey" TEXT NOT NULL,
        "permissions" TEXT[] NOT NULL DEFAULT '{}',
        "lastUsedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        "expiresAt" TIMESTAMP WITH TIME ZONE,
        "revoked" BOOLEAN NOT NULL DEFAULT FALSE
      );
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "ApiKey_userId_workspaceId_idx" ON "ApiKey" ("userId", "workspaceId");`
    );
  } catch (error) {
    console.error("Error checking or creating ApiKey table:", error);
  }
}

export interface ApiKeyMetadata {
  id: string;
  userId: string;
  workspaceId: string | null;
  name: string;
  previewKey: string;
  permissions: string[];
  lastUsedAt: string | null;
  createdAt: string;
  expiresAt: string | null;
  revoked: boolean;
}

/**
 * Generate a new secure API token for a workspace
 */
export async function createApiKeyAction(
  _userId: string,
  workspaceId: string | null,
  name: string,
  permissions: string[],
  expiresInDays: number | null
): Promise<{ success: boolean; rawKey?: string; key?: ApiKeyMetadata; error?: string }> {
  try {
    // Authentication is never optional — the client-supplied _userId is ignored.
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    void _userId;

    // Whitelist scopes; drop anything unrecognised instead of trusting the client.
    const ALLOWED_PERMISSIONS = new Set(["read", "write", "admin"]);
    let safePermissions = (permissions || []).filter(
      (p) => ALLOWED_PERMISSIONS.has(p) || /^(read|write):[a-z][a-z-]*$/.test(p)
    );
    if (safePermissions.length === 0) safePermissions = ["read"];
    // 'admin' scope requires a platform admin (workspace owners: bound path below).
    if (safePermissions.includes("admin") && !authUser.isAdmin && !workspaceId) {
      safePermissions = safePermissions.filter((p) => p !== "admin");
    }

    // If a workspace is bound, verify membership and plan access
    if (workspaceId) {
      const { role } = await requireWorkspaceMember(workspaceId);

      const workspace = await prisma.workspace.findUnique({
        where: { id: workspaceId },
        select: { plan: true, planPeriodEndsAt: true },
      });
      if (!workspace || !WORKSPACE_PLANS[getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt)].developerApiAccess) {
        return { success: false, error: "Developer API keys are available on Team and Institution plans." };
      }
      if (safePermissions.includes("admin") && !authUser.isAdmin && role !== "Owner") {
        safePermissions = safePermissions.filter((p) => p !== "admin");
      }
    } else if (!authUser.isAdmin) {
      // Unbound keys still require a paid plan somewhere the user belongs to —
      // otherwise minting an unbound key would bypass the paywall entirely.
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId },
        select: { workspace: { select: { plan: true, planPeriodEndsAt: true } } },
        take: 20,
      });
      const hasApiAccess = memberships.some(
        (m) => WORKSPACE_PLANS[getEffectiveWorkspacePlan(m.workspace.plan, m.workspace.planPeriodEndsAt)].developerApiAccess
      );
      if (!hasApiAccess) {
        return { success: false, error: "Developer API keys are available on Team and Institution plans." };
      }
    }

    await ensureApiKeyTableExists();

    if (!userId || !name) {
      return { success: false, error: "Missing required parameters" };
    }

    // 1. Create a secure, cryptographically random token
    const randomBytes = crypto.randomBytes(24).toString("hex");
    const rawKey = `ct_live_${randomBytes}`;

    // 2. Hash token for secure comparison
    const hashedKey = crypto.createHash("sha256").update(rawKey).digest("hex");

    // 3. Create key preview (visible in lists)
    const previewKey = `ct_live_••••${rawKey.slice(-6)}`;

    // 4. Calculate expiration timestamp
    const expiresAt = expiresInDays 
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) 
      : null;

    const id = crypto.randomUUID();

    // 5. Store API Key securely using safe parameterized SQL execution
    await prisma.$executeRawUnsafe(`
      INSERT INTO "ApiKey" ("id", "userId", "workspaceId", "name", "hashedKey", "previewKey", "permissions", "expiresAt", "revoked", "createdAt")
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE, NOW())
    `, 
      id, 
      userId, 
      workspaceId, 
      name, 
      hashedKey, 
      previewKey, 
      safePermissions, 
      expiresAt
    );

    const keyMetadata: ApiKeyMetadata = {
      id,
      userId,
      workspaceId,
      name,
      previewKey,
      permissions: safePermissions,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      expiresAt: expiresAt ? expiresAt.toISOString() : null,
      revoked: false
    };

    return { success: true, rawKey, key: keyMetadata };
  } catch (error) {
    console.error("Failed to create API key:", error);
    return { success: false, error: (error as Error).message };
  }
}

interface ApiKeyRawRow {
  id: string;
  userId: string;
  workspaceId: string | null;
  name?: string;
  previewKey?: string;
  permissions?: string[];
  lastUsedAt?: Date | string | null;
  createdAt: Date | string;
  expiresAt?: Date | string | null;
  revoked: boolean;
}

/**
 * Get all API keys for a user's workspace
 */
export async function getApiKeysAction(_userId: string, workspaceId: string | null): Promise<ApiKeyMetadata[]> {
  try {
    // Always scope to the authenticated user — client-supplied _userId is ignored.
    const authUser = await requireAuthenticatedUser();
    const userId = authUser.uid;
    void _userId;

    if (workspaceId) {
      await requireWorkspaceMember(workspaceId);
    }

    await ensureApiKeyTableExists();

    const keys = await prisma.$queryRawUnsafe<ApiKeyRawRow[]>(`
      SELECT "id", "userId", "workspaceId", "name", "previewKey", "permissions", "lastUsedAt", "createdAt", "expiresAt", "revoked"
      FROM "ApiKey"
      WHERE "userId" = $1 AND ("workspaceId" = $2 OR "workspaceId" IS NULL) AND "revoked" = FALSE
      ORDER BY "createdAt" DESC
    `, userId, workspaceId);

    return keys.map(k => ({
      id: k.id,
      userId: k.userId,
      workspaceId: k.workspaceId,
      name: k.name || "",
      previewKey: k.previewKey || "",
      permissions: Array.isArray(k.permissions) ? k.permissions : [],
      lastUsedAt: k.lastUsedAt ? new Date(k.lastUsedAt).toISOString() : null,
      createdAt: new Date(k.createdAt).toISOString(),
      expiresAt: k.expiresAt ? new Date(k.expiresAt).toISOString() : null,
      revoked: k.revoked
    }));
  } catch (error) {
    console.error("Failed to fetch API keys:", error);
    return [];
  }
}

/**
 * Revoke an API key completely
 */
export async function revokeApiKeyAction(keyId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const authUser = await requireAuthenticatedUser();
    await ensureApiKeyTableExists();

    const rows = await prisma.$queryRawUnsafe<Array<{ userId: string; workspaceId: string }>>(
      `SELECT "userId", "workspaceId" FROM "ApiKey" WHERE "id" = $1 LIMIT 1`,
      keyId
    );
    if (rows.length === 0) {
      return { success: false, error: "API key not found." };
    }

    if (rows[0].workspaceId) {
      const { role } = await requireWorkspaceMember(rows[0].workspaceId);
      if (rows[0].userId !== authUser.uid && role !== "Owner" && role !== "Admin") {
        return { success: false, error: "Forbidden: You cannot revoke another member's API key." };
      }
    } else if (rows[0].userId !== authUser.uid && !authUser.isAdmin) {
      // Unbound keys: only their owner (or a platform admin) may revoke.
      return { success: false, error: "Forbidden: You cannot revoke another member's API key." };
    }

    await prisma.$executeRawUnsafe(`
      UPDATE "ApiKey"
      SET "revoked" = TRUE
      WHERE "id" = $1
    `, keyId);

    return { success: true };
  } catch (error) {
    console.error("Failed to revoke API key:", error);
    return { success: false, error: (error as Error).message };
  }
}

/**
 * Validate an API key in incoming request streams and logs activity
 */
export async function validateApiKey(
  rawKey: string, 
  requiredPermission: string,
  ipAddress: string = "127.0.0.1"
): Promise<{ valid: boolean; workspaceId?: string | null; userId?: string; error?: string; planRequired?: boolean }> {
  try {
    await ensureApiKeyTableExists();
    if (process.env.NODE_ENV === "development" && ipAddress) {
      // Track verified client connection
    }

    if (!rawKey.startsWith("ct_live_")) {
      return { valid: false, error: "Invalid credentials prefix" };
    }

    const hashedKey = crypto.createHash("sha256").update(rawKey).digest("hex");

    const keys = await prisma.$queryRawUnsafe<ApiKeyRawRow[]>(`
      SELECT "id", "userId", "workspaceId", "permissions", "expiresAt", "revoked"
      FROM "ApiKey"
      WHERE "hashedKey" = $1 AND "revoked" = FALSE
      LIMIT 1
    `, hashedKey);

    if (keys.length === 0) {
      return { valid: false, error: "Credentials token does not exist" };
    }

    const key = keys[0];

    // Check expiration bounds
    if (key.expiresAt && new Date(key.expiresAt).getTime() < Date.now()) {
      return { valid: false, error: "Credentials token has expired" };
    }

    // Permission validations
    const permissions: string[] = Array.isArray(key.permissions) ? key.permissions : [];
    const hasPermission = 
      permissions.includes("admin") ||
      permissions.includes(requiredPermission) ||
      permissions.some(p => 
        p === requiredPermission || 
        p.startsWith(requiredPermission + ":") || 
        (requiredPermission === "read" && p.startsWith("read")) ||
        (requiredPermission === "write" && p.startsWith("write"))
      );

    if (!hasPermission) {
      return { valid: false, error: `Unauthorized. Key requires permission: ${requiredPermission}` };
    }

    // Check workspace plan. Unbound keys must belong to a user who has at
    // least one workspace on a developer-API plan — otherwise the paywall
    // could be bypassed by minting workspace-less keys.
    if (key.workspaceId) {
      const workspace = await prisma.workspace.findUnique({
        where: { id: key.workspaceId },
        select: { plan: true, planPeriodEndsAt: true },
      });
      if (!workspace || !WORKSPACE_PLANS[getEffectiveWorkspacePlan(workspace.plan, workspace.planPeriodEndsAt)].developerApiAccess) {
        return {
          valid: false,
          planRequired: true,
          error: "Developer API and webhooks require an active Team or Institution plan.",
        };
      }
    } else {
      const memberships = await prisma.workspaceMember.findMany({
        where: { userId: key.userId },
        select: { workspace: { select: { plan: true, planPeriodEndsAt: true } } },
        take: 20,
      });
      const hasApiAccess = memberships.some(
        (m) => WORKSPACE_PLANS[getEffectiveWorkspacePlan(m.workspace.plan, m.workspace.planPeriodEndsAt)].developerApiAccess
      );
      if (!hasApiAccess) {
        return {
          valid: false,
          planRequired: true,
          error: "Developer API and webhooks require an active Team or Institution plan.",
        };
      }
    }

    // Update lastUsedAt in the background
    await prisma.$executeRawUnsafe(`
      UPDATE "ApiKey"
      SET "lastUsedAt" = NOW()
      WHERE "id" = $1
    `, key.id);

    return { valid: true, workspaceId: key.workspaceId, userId: key.userId };
  } catch (error) {
    console.error("Failed to validate key:", error);
    return { valid: false, error: "Internal validation failure" };
  }
}
