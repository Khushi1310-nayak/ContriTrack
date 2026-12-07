import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { signStatePayload } from "@/lib/crypto";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";

const OAUTH_NONCE_COOKIE = "gh_oauth_nonce";

export async function GET(request: NextRequest) {
  const origin = new URL(request.url).origin;
  const authUser = await getAuthenticatedUserFromRequest(request);

  if (!authUser) {
    return NextResponse.redirect(`${origin}/auth?mode=login`);
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(`${origin}/dashboard?github_error=oauth_not_configured`);
  }

  const nonce = crypto.randomBytes(24).toString("hex");
  const signedState = signStatePayload({
    uid: authUser.uid,
    email: authUser.email || "",
    name: authUser.name || "",
    nonce,
    exp: Date.now() + 10 * 60 * 1000,
  });

  const callbackUrl = `${origin}/api/auth/github/callback`;
  const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(callbackUrl)}&scope=repo%20user%20read:org&state=${encodeURIComponent(
    signedState
  )}`;

  const response = NextResponse.redirect(githubAuthUrl);
  response.cookies.set(OAUTH_NONCE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}
