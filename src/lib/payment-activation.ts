// lib/payment-activation.ts
// Idempotent activation of a paid workspace plan after verified payment.

import { prisma } from "@/lib/db";
import { getCurrentPlanPeriod } from "@/lib/workspace-plans";

export type ActivationResult =
  | { success: true; alreadyProcessed: boolean; planType: string; workspaceId: string }
  | { success: false; error: string };

/**
 * Marks a Payment as PAID and applies its six-month entitlement to the
 * workspace - exactly once, even if the checkout callback and the webhook
 * both arrive for the same payment.
 */
export async function activatePaidPlan(orderId: string, razorpayPaymentId: string): Promise<ActivationResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { razorpayOrderId: orderId } });
      if (!payment) {
        return { success: false as const, error: "Payment record not found." };
      }

      if (payment.status === "PAID") {
        return {
          success: true as const,
          alreadyProcessed: true,
          planType: payment.planType,
          workspaceId: payment.workspaceId,
        };
      }

      const now = new Date();
      const period = getCurrentPlanPeriod(now, now);

      // Claim the payment atomically - only one caller can flip it.
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: { not: "PAID" } },
        data: {
          status: "PAID",
          razorpayPaymentId,
          periodStart: period.startsAt,
          periodEnd: period.endsAt,
        },
      });

      if (claimed.count !== 1) {
        return {
          success: true as const,
          alreadyProcessed: true,
          planType: payment.planType,
          workspaceId: payment.workspaceId,
        };
      }

      await tx.workspace.update({
        where: { id: payment.workspaceId },
        data: {
          plan: payment.planType,
          planPeriodStartedAt: period.startsAt,
          planPeriodEndsAt: period.endsAt,
        },
      });

      return {
        success: true as const,
        alreadyProcessed: false,
        planType: payment.planType,
        workspaceId: payment.workspaceId,
      };
    });
  } catch (error) {
    console.error("Plan activation failed:", error);
    return { success: false, error: (error as Error).message || "Activation failed." };
  }
}
