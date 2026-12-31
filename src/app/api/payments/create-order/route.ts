import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest, requireWorkspaceMember } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { WORKSPACE_PLANS, isWorkspacePlan, getTeamPriceInr } from "@/lib/workspace-plans";
import { createRazorpayOrder, getRazorpayKeys, isRazorpayTestMode } from "@/lib/razorpay";
import { rateLimiter } from "@/lib/rate-limit";

/**
 * POST /api/payments/create-order
 *
 * Owner-only. Creates a Razorpay order for a workspace plan purchase and
 * records a CREATED Payment row. The amount is always computed server-side
 * from WORKSPACE_PLANS - the client cannot influence the price.
 *
 * Body: { workspaceId: string, plan: "TEAM" | "INSTITUTION", test?: boolean }
 */
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { keyId, configured } = getRazorpayKeys();
    if (!configured) {
      return NextResponse.json(
        { success: false, error: "Payments are not configured yet. Add Razorpay keys to the environment." },
        { status: 503 }
      );
    }

    const limitResponse = await rateLimiter(`pay-order:${authUser.uid}`);
    if (limitResponse) return limitResponse;

    const body = (await request.json()) as { workspaceId?: string; plan?: string; test?: boolean };
    const workspaceId = body.workspaceId;
    const plan = body.plan;

    if (!workspaceId || !plan || !isWorkspacePlan(plan) || plan === "FREE") {
      return NextResponse.json({ success: false, error: "A workspaceId and a paid plan (TEAM or INSTITUTION) are required." }, { status: 400 });
    }

    // Only the workspace owner can buy a plan.
    await requireWorkspaceMember(workspaceId, ["Owner"]);

    // ₹1 test purchase: allowed for workspace owners in Razorpay TEST mode.
    // In LIVE mode it is restricted to the founder/admin account only, so the
    // founder can run a real ₹1 end-to-end payment (then refund it) without
    // ever exposing a ₹1 full-plan purchase to regular users.
    const wantsTestPurchase = body.test === true;
    const testMode = isRazorpayTestMode();
    if (wantsTestPurchase && !testMode && !authUser.isAdmin) {
      return NextResponse.json(
        { success: false, error: "₹1 test purchases on live payments are restricted to the ContriTrack founder/admin account." },
        { status: 403 }
      );
    }

    // Server-side amount: Team uses the launch-window price while active
    // (₹199 until 30 Jan 2027, then ₹449 automatically).
    const amountInr = plan === "TEAM" ? getTeamPriceInr() : WORKSPACE_PLANS[plan].priceInrPerSemester;
    const amount = wantsTestPurchase ? 100 : amountInr * 100; // paise

    const orderResult = await createRazorpayOrder({
      amount,
      currency: "INR",
      receipt: `ct_${workspaceId.slice(0, 8)}_${Date.now()}`,
      notes: {
        workspaceId,
        planType: plan,
        userId: authUser.uid,
        test: wantsTestPurchase ? "true" : "false",
      },
    });

    if (!orderResult.success) {
      return NextResponse.json({ success: false, error: orderResult.error }, { status: 502 });
    }

    await prisma.payment.create({
      data: {
        razorpayOrderId: orderResult.order.id,
        workspaceId,
        userId: authUser.uid,
        planType: plan,
        amount,
        currency: "INR",
        status: "CREATED",
        isTestPurchase: wantsTestPurchase,
      },
    });

    return NextResponse.json({
      success: true,
      orderId: orderResult.order.id,
      amount,
      currency: "INR",
      keyId,
      planType: plan,
      planLabel: WORKSPACE_PLANS[plan].label,
      isTestPurchase: wantsTestPurchase,
      testMode,
    });
  } catch (error) {
    console.error("Create payment order error:", error);
    const message = error instanceof Error ? error.message : "Failed to create payment order.";
    const status = message.startsWith("Forbidden") ? 403 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
