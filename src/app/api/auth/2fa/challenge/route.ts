import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { verifyFirebaseIdToken } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { sendOTPVerificationEmail } from "@/app/actions/settings-actions";

/**
 * POST /api/auth/2fa/challenge
 *
 * Starts the second-factor challenge for a signed-in Firebase user whose
 * account has two-factor authentication enabled. Generates a 6-digit OTP,
 * stores its SHA-256 hash, and emails it to the account owner.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { idToken?: string };
    const idToken = body?.idToken;
    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json({ success: false, error: "Missing Firebase ID token." }, { status: 400 });
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified) {
      return NextResponse.json({ success: false, error: "Invalid or expired Firebase ID token." }, { status: 401 });
    }

    // Resolve the database user row (by Firebase UID, then email fallback).
    const dbUser =
      (await prisma.user.findUnique({ where: { id: verified.uid } })) ||
      (verified.email ? await prisma.user.findUnique({ where: { email: verified.email } }) : null);

    if (!dbUser) {
      return NextResponse.json({ success: false, error: "User not found in database." }, { status: 404 });
    }

    const security = await prisma.userSecurity.findUnique({ where: { userId: dbUser.id } });
    if (!security?.twoFactorEnabled) {
      return NextResponse.json({ success: true, twoFactorRequired: false });
    }

    // Rate limit: 60 seconds between OTP requests.
    const existing = await prisma.oTPSession.findUnique({ where: { userId: dbUser.id } });
    if (existing && Date.now() - existing.createdAt.getTime() < 60000) {
      return NextResponse.json(
        { success: false, error: "Please wait 60 seconds before requesting a new code." },
        { status: 429 }
      );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    await prisma.oTPSession.upsert({
      where: { userId: dbUser.id },
      update: {
        hashedOtp,
        phone: dbUser.email,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        attempts: 0,
        createdAt: new Date(),
      },
      create: {
        userId: dbUser.id,
        hashedOtp,
        phone: dbUser.email,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const emailResult = await sendOTPVerificationEmail(dbUser.email, dbUser.fullName, otp);
    if (!emailResult.success) {
      console.warn("Failed to send 2FA OTP email:", emailResult.error);
      return NextResponse.json({ success: false, error: "Failed to dispatch verification email." }, { status: 500 });
    }

    // Mask the email for display (e.g. k***@gmail.com).
    const [localPart, domain] = dbUser.email.split("@");
    const maskedEmail = `${localPart.slice(0, 1)}***@${domain}`;

    return NextResponse.json({ success: true, twoFactorRequired: true, email: maskedEmail });
  } catch (error) {
    console.error("2FA challenge error:", error);
    return NextResponse.json({ success: false, error: "Failed to start two-factor challenge." }, { status: 500 });
  }
}
