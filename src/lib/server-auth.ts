import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth } from "@/lib/firebase-admin";
import { prisma } from "@/lib/db";
import { verifyStatePayload } from "@/lib/crypto";

export const SESSION_COOKIE_NAME = "__session";
export const TWO_FACTOR_PROOF_COOKIE_NAME = "2fa_proof";

interface TwoFactorProof {
  uid: string;
  purpose: "2fa";
  exp: number;
}

/** True when the request carries a valid, unexpired 2FA proof cookie for this uid. */
export function hasValidTwoFactorProof(request: NextRequest, uid: string): boolean {
  const rawProof = request.cookies.get(TWO_FACTOR_PROOF_COOKIE_NAME)?.value;
  if (!rawProof) return false;
  const proof = verifyStatePayload<TwoFactorProof>(rawProof);
  if (!proof || proof.purpose !== "2fa" || proof.uid !== uid) return false;
  return Date.now() < proof.exp;
}

/**
 * Bearer-token 2FA gate: a raw Firebase ID token must not bypass the OTP
 * challenge for accounts with 2FA enabled. Returns true when the account
 * has 2FA disabled or the request carries a valid proof cookie.
 */
async function bearerPassesTwoFactorGate(request: NextRequest, user: AuthenticatedUser): Promise<boolean> {
  const dbUser =
    (await prisma.user.findUnique({ where: { id: user.uid }, select: { id: true } })) ||
    (user.email
      ? await prisma.user.findUnique({ where: { email: user.email }, select: { id: true } })
      : null);
  if (!dbUser) return true; // No profile/security row yet — nothing to gate on.
  const security = await prisma.userSecurity.findUnique({
    where: { userId: dbUser.id },
    select: { twoFactorEnabled: true },
  });
  if (!security?.twoFactorEnabled) return true;
  return hasValidTwoFactorProof(request, user.uid);
}

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  isAdmin: boolean;
  decoded: DecodedIdToken;
}

function getConfiguredAdminEmails(): Set<string> {
  const raw = [
    process.env.ADMIN_EMAILS,
    process.env.ADMIN_EMAIL,
    process.env.NEXT_PUBLIC_ADMIN_EMAIL,
  ]
    .filter(Boolean)
    .join(",");

  const configured = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (configured.length === 0) {
    return new Set(["khushinayak127@gmail.com"]);
  }

  return new Set(configured);
}

function isTokenAdmin(decoded: DecodedIdToken): boolean {
  if (decoded.admin === true) return true;
  const email = decoded.email?.toLowerCase();
  if (!email || !decoded.email_verified) return false;
  return getConfiguredAdminEmails().has(email);
}

/**
 * Verifies a Firebase ID token and returns normalized user claims.
 */
export async function verifyFirebaseIdToken(token: string): Promise<AuthenticatedUser | null> {
  if (!token || typeof token !== "string") return null;
  try {
    // checkRevoked: reject tokens minted before a password change / session
    // revocation, not just expired ones.
    const decoded = await adminAuth.verifyIdToken(token, true);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified: Boolean(decoded.email_verified),
      name: typeof decoded.name === "string" ? decoded.name : null,
      isAdmin: isTokenAdmin(decoded),
      decoded,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts and verifies the authenticated Firebase user from the HttpOnly session cookie.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyFirebaseIdToken(token);
  } catch {
    return null;
  }
}

/**
 * Extracts and verifies the authenticated Firebase user from a NextRequest
 * (checking Authorization: Bearer <idToken> first, then the session cookie).
 */
export async function getAuthenticatedUserFromRequest(
  request: NextRequest
): Promise<AuthenticatedUser | null> {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken && !bearerToken.startsWith("ct_live_")) {
      const user = await verifyFirebaseIdToken(bearerToken);
      if (user && (await bearerPassesTwoFactorGate(request, user))) return user;
      if (user) return null; // 2FA-enabled account without proof — never fall through to cookie-less accept
    }
  }
  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!cookieToken) return null;
  return await verifyFirebaseIdToken(cookieToken);
}

/**
 * Requires an authenticated Firebase session; throws if absent or invalid.
 */
export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("Unauthorized: Valid authentication session required.");
  }
  return user;
}

/**
 * Requires an authenticated platform administrator.
 */
export async function requireAdminUser(): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  if (!user.isAdmin) {
    throw new Error("Forbidden: Administrator privileges required.");
  }
  return user;
}

/**
 * Resolves all known database IDs (Firebase UID and matching User row UUID) for an auth user.
 */
export async function resolveCandidateUserIds(authUser: AuthenticatedUser): Promise<string[]> {
  const ids = new Set<string>([authUser.uid]);
  if (authUser.email) {
    const byEmail = await prisma.user.findUnique({
      where: { email: authUser.email },
      select: { id: true },
    });
    if (byEmail) ids.add(byEmail.id);

    const profileByEmail = await prisma.userProfile.findUnique({
      where: { email: authUser.email },
      select: { userId: true },
    });
    if (profileByEmail) ids.add(profileByEmail.userId);
  }
  return Array.from(ids);
}

/**
 * Verifies that the authenticated caller belongs to the target workspace
 * (and optionally holds one of the allowed roles).
 */
export async function requireWorkspaceMember(
  workspaceId: string,
  allowedRoles?: string[]
): Promise<{
  authUser: AuthenticatedUser;
  memberUserId: string;
  role: string;
}> {
  const authUser = await requireAuthenticatedUser();
  if (!workspaceId || !workspaceId.trim()) {
    throw new Error("Bad Request: workspaceId is required.");
  }

  const candidateIds = await resolveCandidateUserIds(authUser);

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { ownerId: true },
  });

  if (!workspace) {
    throw new Error("Not Found: Workspace does not exist.");
  }

  if (candidateIds.includes(workspace.ownerId)) {
    const role = "Owner";
    if (allowedRoles && !allowedRoles.includes(role)) {
      throw new Error("Forbidden: Insufficient workspace role.");
    }
    return { authUser, memberUserId: workspace.ownerId, role };
  }

  const membership = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      userId: { in: candidateIds },
    },
  });

  if (!membership) {
    throw new Error("Forbidden: You are not a member of this workspace.");
  }

  if (allowedRoles && !allowedRoles.includes(membership.role)) {
    throw new Error("Forbidden: Insufficient workspace permissions.");
  }

  return { authUser, memberUserId: membership.userId, role: membership.role };
}
