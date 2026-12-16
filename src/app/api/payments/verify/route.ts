import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { activatePaidPlan } from "@/lib/payment-activation";

/**
 * POST /api/payments/verify
 *
 * Verifies the Razorpay checkout callback signature (defense in depth) and
 * activates the plan. Idempotent: the webhook may also arrive for the same
 * payment - only one of them applies the entitlement.
 *
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 */
export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    const orderId = body.razorpay_order_id;
    const paymentId = body.razorpay_payment_id;
    const signature = body.razorpay_signature;

    if (!orderId || !paymentId || !signature) {
      return NextResponse.json({ success: false, error: "Missing payment verification fields." }, { status: 400 });
    }

    // The order must belong to this user.
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
    if (!payment || payment.userId !== authUser.uid) {
      return NextResponse.json({ success: false, error: "Payment order not found for this account." }, { status: 404 });
    }

    if (!verifyCheckoutSignature({ orderId, paymentId, signature })) {
      console.warn("Razorpay signature verification failed for order", orderId);
      return NextResponse.json({ success: false, error: "Payment signature verification failed." }, { status: 400 });
    }

    const activation = await activatePaidPlan(orderId, paymentId);
    if (!activation.success) {
      return NextResponse.json({ success: false, error: activation.error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      planType: activation.planType,
      workspaceId: activation.workspaceId,
      alreadyProcessed: activation.alreadyProcessed,
    });
  } catch (error) {
    console.error("Payment verify error:", error);
    return NextResponse.json({ success: false, error: "Failed to verify payment." }, { status: 500 });
  }
}
