import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createNotification } from "@/lib/notifications";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";
import { prisma } from "@/lib/db";

/**
 * Programmatic Web Push HTTP POST trigger.
 * Authenticated by either (a) a signed-in user who is a member of the target
 * workspace (senderId is forced to their UID — spoofing is rejected), or
 * (b) a server-to-server call bearing CRON_SECRET.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      workspaceId,
      senderId,
      receiverId,
      type,
      title,
      message,
      priority,
      actionUrl
    } = body;

    if (!workspaceId || !receiverId || !type || !title || !message || !priority) {
      return NextResponse.json(
        { success: false, error: "Missing required parameters" },
        { status: 400 }
      );
    }

    const cronSecret = process.env.CRON_SECRET || "";
    const authHeader = request.headers.get("authorization") || "";
    const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    const isCronCall =
      cronSecret.length > 0 &&
      bearer.length === cronSecret.length &&
      crypto.timingSafeEqual(Buffer.from(bearer), Buffer.from(cronSecret));

    let effectiveSenderId: string | undefined = senderId;

    if (!isCronCall) {
      const authUser = await getAuthenticatedUserFromRequest(request);
      if (!authUser) {
        return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
      }
      // Sender spoofing guard: you can only send as yourself.
      if (senderId && senderId !== authUser.uid) {
        return NextResponse.json({ success: false, error: "Forbidden: senderId does not match authenticated user" }, { status: 403 });
      }
      effectiveSenderId = authUser.uid;

      // Caller must belong to the target workspace.
      const member = await prisma.workspaceMember.findFirst({
        where: { workspaceId, userId: authUser.uid },
        select: { id: true },
      });
      if (!member) {
        return NextResponse.json({ success: false, error: "Forbidden: not a workspace member" }, { status: 403 });
      }
    }

    const res = await createNotification({
      workspaceId,
      senderId: effectiveSenderId,
      receiverId,
      type,
      title,
      message,
      priority,
      actionUrl
    });

    if (!res.success) {
      return NextResponse.json(
        { success: false, error: res.error },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, notification: res.notification });
  } catch (err: unknown) {
    console.error("Error in api/push/send route:", err);
    return NextResponse.json(
      { success: false, error: "Failed to dispatch notification" },
      { status: 500 }
    );
  }
}
