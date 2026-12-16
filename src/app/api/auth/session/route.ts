import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifyFirebaseIdToken } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { signStatePayload, verifyStatePayload } from "@/lib/crypto";

export const TWO_FACTOR_PROOF_COOKIE = "2fa_proof";

interface TwoFactorProof {
  uid: string;
  purpose: "2fa";
  exp: number;
}

function cookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
  };
}

function isTwoFactorSatisfied(request: NextRequest, uid: string): boolean {
  const rawProof = request.cookies.get(TWO_FACTOR_PROOF_COOKIE)?.value;
  if (!rawProof) return false;
  const proof = verifyStatePayload<TwoFactorProof>(rawProof);
  if (!proof || proof.purpose !== "2fa" || proof.uid !== uid) return false;
  return Date.now() < proof.exp;
}

/**
 * POST /api/auth/session
 *
 * Establishes the server session cookie. When the account has two-factor
 * authentication enabled, the cookie is withheld until a verified 2FA proof
 * is present (set by /api/auth/2fa/verify after a valid OTP).
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { idToken?: string };
    const idToken = body?.idToken;

    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json(
        { success: false, error: "Missing Firebase ID token." },
        { status: 400 }
      );
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired Firebase ID token." },
        { status: 401 }
      );
    }

    // Two-factor gate: refuse to establish the server session until the
    // OTP challenge has been completed for this account.
    const dbUser =
      (await prisma.user.findUnique({ where: { id: verified.uid }, select: { id: true } })) ||
      (verified.email
        ? await prisma.user.findUnique({ where: { email: verified.email }, select: { id: true } })
        : null);
    const security = await prisma.userSecurity.findUnique({
      where: { userId: dbUser?.id ?? verified.uid },
      select: { twoFactorEnabled: true },
    });

    if (security?.twoFactorEnabled && !isTwoFactorSatisfied(request, verified.uid)) {
      const response = NextResponse.json({
        success: false,
        requiresTwoFactor: true,
        uid: verified.uid,
        email: verified.email,
        error: "Two-factor authentication required.",
      });
      // Ensure no stale session cookie lingers.
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        ...cookieOptions(process.env.NODE_ENV === "production"),
        maxAge: 0,
      });
      return response;
    }

    const response = NextResponse.json({
      success: true,
      uid: verified.uid,
      isAdmin: verified.isAdmin,
    });

    response.cookies.set(SESSION_COOKIE_NAME, idToken, {
      ...cookieOptions(process.env.NODE_ENV === "production"),
      maxAge: 60 * 60, // 1 hour (matches Firebase ID token lifetime)
    });

    return response;
  } catch (error) {
    console.error("Session sync error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to establish session." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...cookieOptions(process.env.NODE_ENV === "production"),
    maxAge: 0,
  });
  // Clear any two-factor proof so the next login is challenged again.
  response.cookies.set(TWO_FACTOR_PROOF_COOKIE, "", {
    ...cookieOptions(process.env.NODE_ENV === "production"),
    maxAge: 0,
  });
  return response;
}
