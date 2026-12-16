// lib/razorpay.ts
// Minimal Razorpay integration using the REST API (no SDK dependency).

import crypto from "crypto";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

export function getRazorpayKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  return { keyId, keySecret, configured: Boolean(keyId && keySecret) };
}

export function isRazorpayTestMode(): boolean {
  const { keyId } = getRazorpayKeys();
  return keyId.startsWith("rzp_test_");
}

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status: string;
}

/**
 * Creates a Razorpay order via the Orders API.
 * amount is in the smallest currency unit (paise for INR).
 */
export async function createRazorpayOrder(input: {
  amount: number;
  currency: string;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{ success: true; order: RazorpayOrder } | { success: false; error: string }> {
  const { keyId, keySecret, configured } = getRazorpayKeys();
  if (!configured) {
    return { success: false, error: "Payments are not configured yet (missing Razorpay keys)." };
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: input.amount,
        currency: input.currency,
        receipt: input.receipt,
        notes: input.notes,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("Razorpay order creation failed:", res.status, errBody);
      return { success: false, error: `Razorpay rejected the order (HTTP ${res.status}).` };
    }

    const order = (await res.json()) as RazorpayOrder;
    return { success: true, order };
  } catch (error) {
    console.error("Razorpay order request error:", error);
    return { success: false, error: "Could not reach the payment gateway." };
  }
}

/**
 * Verifies the checkout callback signature:
 * HMAC-SHA256(order_id + "|" + payment_id, key_secret)
 */
export function verifyCheckoutSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { keySecret, configured } = getRazorpayKeys();
  if (!configured) return false;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");
  return timingSafeEqualHex(expected, input.signature);
}

/**
 * Verifies the X-Razorpay-Signature header on webhook deliveries:
 * HMAC-SHA256(rawBody, webhook_secret)
 */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  if (!webhookSecret || !signature) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  return timingSafeEqualHex(expected, signature);
}

/**
 * Issues a (partial or full) refund for a captured payment.
 */
export async function refundRazorpayPayment(
  razorpayPaymentId: string,
  amount?: number
): Promise<{ success: true } | { success: false; error: string }> {
  const { keyId, keySecret, configured } = getRazorpayKeys();
  if (!configured) return { success: false, error: "Payments are not configured." };

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(razorpayPaymentId)}/refund`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify(amount ? { amount } : {}),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error("Razorpay refund failed:", res.status, errBody);
      return { success: false, error: `Razorpay rejected the refund (HTTP ${res.status}).` };
    }
    return { success: true };
  } catch (error) {
    console.error("Razorpay refund request error:", error);
    return { success: false, error: "Could not reach the payment gateway." };
  }
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}
