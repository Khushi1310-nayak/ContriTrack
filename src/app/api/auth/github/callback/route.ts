import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { encrypt, verifyStatePayload } from "@/lib/crypto";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";

const OAUTH_NONCE_COOKIE = "gh_oauth_nonce";

interface GitHubOAuthState {
  uid: string;
  email: string;
  name: string;
  nonce: string;
  exp: number;
}

function redirectWithError(origin: string, code: string) {
  const res = NextResponse.redirect(`${origin}/dashboard?github_error=${encodeURIComponent(code)}`);
  res.cookies.set(OAUTH_NONCE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") || "";

  if (!code || !state) {
    return redirectWithError(origin, "missing_oauth_parameters");
  }

  const authUser = await getAuthenticatedUserFromRequest(request);
  if (!authUser) {
    return NextResponse.redirect(`${origin}/auth?mode=login`);
  }

  const parsedState = verifyStatePayload<GitHubOAuthState>(state);
  const cookieNonce = request.cookies.get(OAUTH_NONCE_COOKIE)?.value || "";

  const noncesMatch =
    Boolean(parsedState?.nonce && cookieNonce) &&
    parsedState!.nonce.length === cookieNonce.length &&
    crypto.timingSafeEqual(Buffer.from(parsedState!.nonce), Buffer.from(cookieNonce));

  if (
    !parsedState ||
    !noncesMatch ||
    parsedState.uid !== authUser.uid ||
    Date.now() > parsedState.exp
  ) {
    return redirectWithError(origin, "invalid_oauth_state");
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return redirectWithError(origin, "oauth_not_configured");
  }

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    const tokenData = (await tokenResponse.json()) as { access_token?: string; error?: string };

    if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) {
      console.warn("GitHub OAuth token exchange failed:", tokenData.error || tokenResponse.status);
      return redirectWithError(origin, "token_exchange_failed");
    }

    const accessToken = tokenData.access_token;

    const profileResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "ContriTrack-Dashboard",
      },
    });

    if (!profileResponse.ok) {
      return redirectWithError(origin, "github_profile_fetch_failed");
    }

    const userProfile = (await profileResponse.json()) as { login?: string; avatar_url?: string };
    if (!userProfile.login) {
      return redirectWithError(origin, "invalid_github_profile");
    }

    await saveGitHubConnection(
      authUser.uid,
      authUser.email || parsedState.email,
      authUser.name || parsedState.name,
      userProfile.login,
      userProfile.avatar_url || "",
      accessToken
    );

    const response = NextResponse.redirect(`${origin}/dashboard?github_connected=true`);
    response.cookies.set(OAUTH_NONCE_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error: unknown) {
    console.error("OAuth flow callback exception occurred:", error);
    return redirectWithError(origin, "oauth_callback_exception");
  }
}

async function saveGitHubConnection(
  userId: string,
  email: string,
  name: string,
  username: string,
  avatarUrl: string,
  accessToken: string
) {
  const resolvedEmail = email || `${username}@users.noreply.github.com`;
  const resolvedName = name || username;

  const existingById = await prisma.user.findUnique({ where: { id: userId } });
  const dbUser = existingById
    ? await prisma.user.update({
        where: { id: existingById.id },
        data: { githubUsername: username },
      })
    : await prisma.user.upsert({
        where: { email: resolvedEmail },
        update: {
          fullName: resolvedName,
          githubUsername: username,
        },
        create: {
          id: userId,
          email: resolvedEmail,
          fullName: resolvedName,
          githubUsername: username,
          university: "Active Contributor",
        },
      });

  const encryptedToken = encrypt(accessToken);

  await prisma.gitHubAccount.upsert({
    where: { userId: dbUser.id },
    update: {
      accessToken: encryptedToken,
      username,
      avatarUrl,
    },
    create: {
      userId: dbUser.id,
      accessToken: encryptedToken,
      username,
      avatarUrl,
    },
  });
}
