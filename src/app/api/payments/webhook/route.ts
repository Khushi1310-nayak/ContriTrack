import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { activatePaidPlan } from "@/lib/payment-activation";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        status?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
      };
    };
  };
}

/**
 * POST /api/payments/webhook
 *
 * Razorpay webhook endpoint - the source of truth for payment outcomes.
 * Verifies the X-Razorpay-Signature header against the raw request body,
 * then handles payment.captured / payment.failed / refund.processed
 * idempotently.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!signature) {
    return NextResponse.json({ success: false, error: "Missing signature header." }, { status: 400 });
  }

  if (!verifyWebhookSignature(rawBody, signature)) {
    console.warn("Razorpay webhook signature verification failed.");
    return NextResponse.json({ success: false, error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: RazorpayWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const event = payload.event || "";
  const paymentEntity = payload.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  const paymentId = paymentEntity?.id;

  try {
    if (event === "payment.captured" && orderId && paymentId) {
      const activation = await activatePaidPlan(orderId, paymentId);
      if (!activation.success) {
        console.error("Webhook activation failed:", activation.error);
        return NextResponse.json({ success: false, error: activation.error }, { status: 500 });
      }
      console.log(`Webhook payment.captured applied for ${orderId} (already: ${activation.alreadyProcessed})`);
    } else if (event === "payment.failed" && orderId) {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: orderId, status: { not: "PAID" } },
        data: { status: "FAILED" },
      });
    } else if (event === "refund.processed") {
      const refundedPaymentId = payload.payload?.refund?.entity?.payment_id;
      if (refundedPaymentId) {
        await prisma.payment.updateMany({
          where: { razorpayPaymentId: refundedPaymentId },
          data: { status: "REFUNDED" },
        });
      }
    }
    // Unknown events are acknowledged so Razorpay stops retrying them.

    return NextResponse.json({ success: true, event });
  } catch (error) {
    console.error("Razorpay webhook handling error:", error);
    return NextResponse.json({ success: false, error: "Webhook processing failed." }, { status: 500 });
  }
}
