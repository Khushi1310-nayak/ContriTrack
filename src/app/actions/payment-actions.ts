"use server";

import { prisma } from "@/lib/db";
import { requireAdminUser, requireWorkspaceMember } from "@/lib/server-auth";
import { refundRazorpayPayment } from "@/lib/razorpay";

export interface PaymentRecord {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  workspaceId: string;
  workspaceName: string;
  planType: string;
  amount: number;
  currency: string;
  status: string;
  isTestPurchase: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  createdAt: string;
}

function serializePayment(
  payment: {
    id: string;
    razorpayOrderId: string;
    razorpayPaymentId: string | null;
    workspaceId: string;
    planType: string;
    amount: number;
    currency: string;
    status: string;
    isTestPurchase: boolean;
    periodStart: Date | null;
    periodEnd: Date | null;
    createdAt: Date;
  },
  workspaceName: string
): PaymentRecord {
  return {
    id: payment.id,
    razorpayOrderId: payment.razorpayOrderId,
    razorpayPaymentId: payment.razorpayPaymentId,
    workspaceId: payment.workspaceId,
    workspaceName,
    planType: payment.planType,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status,
    isTestPurchase: payment.isTestPurchase,
    periodStart: payment.periodStart ? payment.periodStart.toISOString() : null,
    periodEnd: payment.periodEnd ? payment.periodEnd.toISOString() : null,
    createdAt: payment.createdAt.toISOString(),
  };
}

/** Admin: list the latest payment records across all workspaces. */
export async function getPaymentsForAdmin(): Promise<{ success: boolean; payments?: PaymentRecord[]; error?: string }> {
  try {
    await requireAdminUser();
    const rows = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { workspace: { select: { name: true } } },
    });
    return {
      success: true,
      payments: rows.map((p) => serializePayment(p, p.workspace?.name || "Unknown workspace")),
    };
  } catch (error) {
    console.error("Failed to load payments for admin:", error);
    return { success: false, error: "Administrator access is required." };
  }
}

/** Admin: issue a full refund for a paid payment via Razorpay. */
export async function refundPaymentAction(paymentId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdminUser();
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) return { success: false, error: "Payment not found." };
    if (payment.status !== "PAID" || !payment.razorpayPaymentId) {
      return { success: false, error: "Only completed payments can be refunded." };
    }

    const refund = await refundRazorpayPayment(payment.razorpayPaymentId, payment.amount);
    if (!refund.success) return { success: false, error: refund.error };

    await prisma.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } });
    return { success: true };
  } catch (error) {
    console.error("Refund action failed:", error);
    return { success: false, error: (error as Error).message || "Refund failed." };
  }
}

/** Workspace members: list payments (for invoices) of their workspace. */
export async function getWorkspacePaymentsAction(
  workspaceId: string
): Promise<{ success: boolean; payments?: PaymentRecord[]; error?: string }> {
  try {
    await requireWorkspaceMember(workspaceId);
    const [rows, workspace] = await Promise.all([
      prisma.payment.findMany({
        where: { workspaceId },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } }),
    ]);
    return {
      success: true,
      payments: rows.map((p) => serializePayment(p, workspace?.name || "Workspace")),
    };
  } catch (error) {
    console.error("Failed to load workspace payments:", error);
    return { success: false, error: "You must be a workspace member to view invoices." };
  }
}
