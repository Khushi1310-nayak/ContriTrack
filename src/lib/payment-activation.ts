// lib/payment-activation.ts
// Idempotent activation of a paid workspace plan after verified payment.

import { prisma } from "@/lib/db";
import { getCurrentPlanPeriod, getPlanGraceEnd } from "@/lib/workspace-plans";
import { sendPlanPurchaseEmails, resolveUserEmailByAnyId } from "@/lib/email";

export type ActivationResult =
  | { success: true; alreadyProcessed: boolean; planType: string; workspaceId: string; renewed?: boolean }
  | { success: false; error: string };

/**
 * Marks a Payment as PAID and applies its six-month entitlement to the
 * workspace - exactly once, even if the checkout callback and the webhook
 * both arrive for the same payment.
 */
export async function activatePaidPlan(orderId: string, razorpayPaymentId: string): Promise<ActivationResult> {
  try {
    const txResult = await prisma.$transaction(async (tx) => {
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

      // Renewal stacking: if the same plan is still active, the new six
      // months start at the current expiry so early renewal loses no days.
      const workspace = await tx.workspace.findUnique({
        where: { id: payment.workspaceId },
        select: { plan: true, planPeriodEndsAt: true, name: true },
      });
      // Also counts during the 7-day grace period: the new period then
      // starts at the original expiry (grace days are not charged twice).
      const renewed = Boolean(
        workspace &&
          workspace.plan === payment.planType &&
          workspace.planPeriodEndsAt &&
          getPlanGraceEnd(workspace.planPeriodEndsAt) > now
      );
      const period = renewed
        ? getCurrentPlanPeriod(workspace!.planPeriodEndsAt!, workspace!.planPeriodEndsAt!)
        : getCurrentPlanPeriod(now, now);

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
        renewed,
        planType: payment.planType,
        workspaceId: payment.workspaceId,
        periodStart: period.startsAt,
        periodEnd: period.endsAt,
        workspaceName: workspace?.name ?? "Workspace",
      };
    });

    // Post-commit emails (buyer confirmation with renewal terms + founder ping).
    // Best-effort: failures are logged inside sendPlanPurchaseEmails, never thrown.
    if (txResult.success && !txResult.alreadyProcessed) {
      const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId } });
      const buyer = payment ? await prisma.user.findUnique({ where: { id: payment.userId } }) : null;
      const buyerEmail = payment ? buyer?.email ?? (await resolveUserEmailByAnyId(payment.userId)) : null;
      if (payment && buyerEmail && "periodEnd" in txResult) {
        await sendPlanPurchaseEmails({
          buyerEmail,
          buyerName: buyer?.fullName || "Teammate",
          workspaceName: txResult.workspaceName ?? "Workspace",
          planType: payment.planType,
          amountPaise: payment.amount,
          currency: payment.currency,
          periodStart: txResult.periodStart ?? payment.periodStart ?? new Date(),
          periodEnd: txResult.periodEnd ?? payment.periodEnd ?? new Date(),
          isTestPurchase: payment.isTestPurchase,
          renewed: Boolean(txResult.renewed),
        });
      }
    }

    return txResult;
  } catch (error) {
    console.error("Plan activation failed:", error);
    return { success: false, error: (error as Error).message || "Activation failed." };
  }
}
