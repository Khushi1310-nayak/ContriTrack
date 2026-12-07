import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifyFirebaseIdToken } from "@/lib/server-auth";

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

    const response = NextResponse.json({
      success: true,
      uid: verified.uid,
      isAdmin: verified.isAdmin,
    });

    response.cookies.set(SESSION_COOKIE_NAME, idToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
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
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
