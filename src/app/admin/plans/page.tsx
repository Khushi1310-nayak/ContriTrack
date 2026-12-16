"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Loader2, RefreshCw, X, CreditCard, RotateCcw } from "lucide-react";
import { getPendingWorkspacePlanRequests, reviewWorkspacePlanRequest } from "@/app/actions/plan-actions";
import { getPaymentsForAdmin, refundPaymentAction, PaymentRecord } from "@/app/actions/payment-actions";
import { WORKSPACE_PLANS } from "@/lib/workspace-plans";

interface PlanRequest {
  id: string;
  requestedPlan: "TEAM" | "INSTITUTION";
  requestedBy: string;
  requestedAt: Date | string;
  institutionName: string | null;
  institutionWebsite: string | null;
  workspace: {
    id: string;
    name: string;
    ownerId: string;
    _count: { members: number };
  };
}

export default function AdminPlanRequestsPage() {
  const [requests, setRequests] = useState<PlanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [refundingId, setRefundingId] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    const result = await getPaymentsForAdmin();
    if (result.success && result.payments) {
      setPayments(result.payments);
    } else if (result.error) {
      setError(result.error);
    }
    setPaymentsLoading(false);
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleRefund = async (payment: PaymentRecord) => {
    const confirmed = window.confirm(
      `Refund ${payment.currency} ${(payment.amount / 100).toFixed(2)} for order ${payment.razorpayOrderId}?\n\nThis sends a real refund through Razorpay.`
    );
    if (!confirmed) return;
    setRefundingId(payment.id);
    setError("");
    const result = await refundPaymentAction(payment.id);
    if (result.success) {
      setNotice(`Refund issued for ${payment.razorpayOrderId}.`);
      await loadPayments();
    } else {
      setError(result.error || "Refund failed.");
    }
    setRefundingId(null);
  };

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const result = await getPendingWorkspacePlanRequests();
    if (result.success) {
      setRequests(result.requests as PlanRequest[]);
      setError("");
    } else {
      setError(result.error || "Could not load upgrade requests.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    getPendingWorkspacePlanRequests().then((result) => {
      if (!active) return;
      if (result.success) {
        setRequests(result.requests as PlanRequest[]);
        setError("");
      } else {
        setError(result.error || "Could not load upgrade requests.");
      }
      setLoading(false);
    }).catch(() => {
      if (active) {
        setError("Could not load upgrade requests.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  async function review(requestId: string, decision: "APPROVE" | "REJECT") {
    setWorkingId(requestId);
    setError("");
    setNotice("");
    const result = await reviewWorkspacePlanRequest(requestId, decision);
    if (result.success) {
      setNotice(decision === "APPROVE" ? "Plan approved for the current six-month term." : "Request rejected.");
      await loadRequests();
    } else {
      setError(result.error || "Could not review this request.");
    }
    setWorkingId(null);
  }

  return (
    <main className="min-h-screen bg-[#11121b] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <Link href="/admin/users" className="mb-4 inline-flex items-center gap-2 text-xs text-[#a6a4b1] hover:text-[#F2C1A3]"><ArrowLeft size={14} /> Admin users</Link>
            <h1 className="text-3xl font-serif">Workspace plan requests</h1>
            <p className="mt-2 text-sm text-[#a6a4b1]">Review beta upgrades. Approval activates the requested six-month plan; no payment is collected.</p>
          </div>
          <button onClick={() => void loadRequests()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/10 px-4 text-xs text-white hover:border-[#F2C1A3]/50 disabled:opacity-50">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </header>

        {notice && <p role="status" className="mt-5 rounded-lg border border-emerald-300/20 bg-emerald-300/[0.05] p-3 text-sm text-emerald-200">{notice}</p>}
        {error && <p role="alert" className="mt-5 rounded-lg border border-rose-300/20 bg-rose-300/[0.05] p-3 text-sm text-rose-200">{error}</p>}

        {loading ? (
          <div className="flex items-center gap-3 py-16 text-sm text-[#a6a4b1]"><Loader2 className="animate-spin" size={18} /> Loading requests…</div>
        ) : requests.length === 0 ? (
          <p className="py-16 text-sm text-[#a6a4b1]">No pending plan requests.</p>
        ) : (
          <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
            {requests.map((request) => (
              <article key={request.id} className="grid gap-5 py-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">{WORKSPACE_PLANS[request.requestedPlan].label} request</p>
                  <h2 className="mt-1 text-lg font-medium">{request.workspace.name}</h2>
                  <p className="mt-1 text-xs text-[#a6a4b1]">{request.workspace._count.members} current members · requested {new Date(request.requestedAt).toLocaleDateString()}</p>
                  {request.institutionName && (
                    <p className="mt-2 text-xs text-[#c5c2ce]">Institution: {request.institutionName}{request.institutionWebsite ? <> · <a className="underline" href={request.institutionWebsite} target="_blank" rel="noreferrer">{request.institutionWebsite}</a></> : null}</p>
                  )}
                  <p className="mt-2 text-[10px] text-[#857C91]">Owner UID: {request.requestedBy}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => void review(request.id, "REJECT")} disabled={workingId === request.id} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-xs text-white hover:border-rose-300/50 hover:text-rose-200 disabled:opacity-50">
                    <X size={14} /> Reject
                  </button>
                  <button onClick={() => void review(request.id, "APPROVE")} disabled={workingId === request.id} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#F2C1A3] px-4 text-xs font-semibold text-[#12131e] hover:bg-[#F8CCAA] disabled:opacity-50">
                    {workingId === request.id ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />} Approve
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Payments ledger */}
        <section className="mt-14">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-serif"><CreditCard size={17} className="text-[#F2C1A3]" /> Payments</h2>
              <p className="mt-1 text-xs text-[#a6a4b1]">Latest Razorpay transactions across all workspaces. Refunds are sent through Razorpay.</p>
            </div>
            <button
              onClick={() => void loadPayments()}
              disabled={paymentsLoading}
              className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 px-4 text-xs text-white hover:border-[#F2C1A3]/50 disabled:opacity-50"
            >
              <RefreshCw size={12} className={paymentsLoading ? "animate-spin" : ""} /> Refresh
            </button>
          </header>

          {paymentsLoading ? (
            <div className="flex items-center gap-3 py-10 text-sm text-[#a6a4b1]"><Loader2 className="animate-spin" size={16} /> Loading payments…</div>
          ) : payments.length === 0 ? (
            <p className="py-10 text-sm text-[#a6a4b1]">No payments recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-white/[0.03] font-mono text-[10px] uppercase tracking-wider text-[#a6a4b1]">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Workspace</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-white/[0.02] transition">
                      <td className="px-4 py-3 font-mono text-[10px] text-[#c5c2ce]">{payment.razorpayOrderId}</td>
                      <td className="px-4 py-3 text-white">{payment.workspaceName}</td>
                      <td className="px-4 py-3">
                        {WORKSPACE_PLANS[payment.planType as "TEAM" | "INSTITUTION"]?.label || payment.planType}
                        {payment.isTestPurchase && <span className="ml-2 rounded bg-amber-400/10 px-1.5 py-0.5 text-[9px] text-amber-300">TEST</span>}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-white">{payment.currency} {(payment.amount / 100).toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded px-2 py-0.5 text-[9px] font-mono uppercase ${payment.status === "PAID" ? "bg-emerald-400/10 text-emerald-300" :
                            payment.status === "REFUNDED" ? "bg-purple-400/10 text-purple-300" :
                              payment.status === "FAILED" ? "bg-rose-400/10 text-rose-300" : "bg-white/5 text-[#a6a4b1]"
                          }`}>{payment.status}</span>
                      </td>
                      <td className="px-4 py-3 text-[#a6a4b1]">{new Date(payment.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right">
                        {payment.status === "PAID" ? (
                          <button
                            onClick={() => void handleRefund(payment)}
                            disabled={refundingId === payment.id}
                            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[10px] text-white hover:border-rose-300/50 hover:text-rose-200 disabled:opacity-50"
                          >
                            {refundingId === payment.id ? <Loader2 size={10} className="animate-spin" /> : <RotateCcw size={10} />} Refund
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#525871]">–</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
