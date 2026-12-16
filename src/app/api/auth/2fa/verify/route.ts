import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { SESSION_COOKIE_NAME, verifyFirebaseIdToken } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { signStatePayload } from "@/lib/crypto";
import { TWO_FACTOR_PROOF_COOKIE } from "@/app/api/auth/session/route";

/**
 * POST /api/auth/2fa/verify
 *
 * Verifies the emailed OTP for a 2FA-enabled account. On success it sets a
 * short-lived signed proof cookie AND the server session cookie, completing
 * the sign-in.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { idToken?: string; code?: string };
    const idToken = body?.idToken;
    const code = (body?.code || "").trim();

    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json({ success: false, error: "Missing Firebase ID token." }, { status: 400 });
    }
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ success: false, error: "Enter the 6-digit code." }, { status: 400 });
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return NextResponse.json({ success: false, error: "Invalid or expired Firebase ID token." }, { status: 401 });
    }

    const dbUser =
      (await prisma.user.findUnique({ where: { id: verified.uid } })) ||
      (verified.email ? await prisma.user.findUnique({ where: { email: verified.email } }) : null);

    if (!dbUser) {
      return NextResponse.json({ success: false, error: "User not found in database." }, { status: 404 });
    }

    const session = await prisma.oTPSession.findUnique({ where: { userId: dbUser.id } });
    if (!session) {
      return NextResponse.json({ success: false, error: "No active verification code. Request a new one." }, { status: 400 });
    }

    if (session.expiresAt < new Date()) {
      await prisma.oTPSession.delete({ where: { userId: dbUser.id } });
      return NextResponse.json({ success: false, error: "Code expired. Request a new one." }, { status: 400 });
    }

    if (session.attempts >= 5) {
      await prisma.oTPSession.delete({ where: { userId: dbUser.id } });
      return NextResponse.json({ success: false, error: "Too many failed attempts. Request a new code." }, { status: 429 });
    }

    const hashedInput = crypto.createHash("sha256").update(code).digest("hex");
    if (hashedInput !== session.hashedOtp) {
      await prisma.oTPSession.update({
        where: { userId: dbUser.id },
        data: { attempts: session.attempts + 1 },
      });
      return NextResponse.json({ success: false, error: "Invalid verification code." }, { status: 401 });
    }

    // Success: consume the OTP.
    await prisma.oTPSession.delete({ where: { userId: dbUser.id } });

    // Signed proof (session cookie - cleared when the browser closes),
    // with a hard 24h expiry bound inside the payload.
    const proof = signStatePayload({
      uid: verified.uid,
      purpose: "2fa",
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    const isProd = process.env.NODE_ENV === "production";
    const response = NextResponse.json({ success: true, uid: verified.uid });

    response.cookies.set(TWO_FACTOR_PROOF_COOKIE, proof, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
    });

    // Establish the server session now that the second factor is proven.
    response.cookies.set(SESSION_COOKIE_NAME, idToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("2FA verify error:", error);
    return NextResponse.json({ success: false, error: "Failed to verify code." }, { status: 500 });
  }
}
