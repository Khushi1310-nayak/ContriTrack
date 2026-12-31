"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, CreditCard } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { fetchUserWorkspaces } from "@/app/actions/team-actions";
import { getWorkspacePlanSummary, requestWorkspacePlanUpgrade } from "@/app/actions/plan-actions";
import { getWorkspacePaymentsAction, type PaymentRecord } from "@/app/actions/payment-actions";
import { WORKSPACE_PLANS, getPlanPrices, TEAM_LAUNCH_END_LABEL, type WorkspacePlanName } from "@/lib/workspace-plans";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/** Generates a printable HTML invoice from a payment record and downloads it. */
function downloadInvoice(payment: PaymentRecord) {
  const amount = (payment.amount / 100).toFixed(2);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>ContriTrack Invoice ${payment.razorpayOrderId}</title>
<style>
  body{font-family:system-ui,sans-serif;background:#f4f4f7;padding:40px;color:#1b1c2b}
  .card{max-width:640px;margin:auto;background:#fff;border-radius:16px;padding:40px;box-shadow:0 4px 24px rgba(0,0,0,.08)}
  h1{font-size:24px;margin:0;color:#b5836a} .muted{color:#6b7280;font-size:13px}
  table{width:100%;border-collapse:collapse;margin-top:24px}
  td,th{padding:12px 0;border-bottom:1px solid #eee;font-size:14px;text-align:left}
  th{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6b7280}
  .right{text-align:right} .total{font-weight:700;font-size:16px;border-bottom:none}
</style></head><body><div class="card">
  <h1>ContriTrack</h1>
  <p class="muted">Academic Collaboration &amp; Contribution Analytics</p>
  <h2 style="margin:28px 0 4px">Invoice</h2>
  <p class="muted">${payment.workspaceName} &middot; ${new Date(payment.createdAt).toLocaleDateString()}</p>
  <table>
    <tr><th>Description</th><th class="right">Amount</th></tr>
    <tr>
      <td>${payment.planType} plan &mdash; 6 month semester${payment.isTestPurchase ? " (test purchase)" : ""}<br/>
      <span class="muted">Order: ${payment.razorpayOrderId}${payment.razorpayPaymentId ? ` &middot; Payment: ${payment.razorpayPaymentId}` : ""}</span></td>
      <td class="right">${payment.currency} ${amount}</td>
    </tr>
    <tr><td class="total">Total</td><td class="total right">${payment.currency} ${amount}</td></tr>
  </table>
  <p class="muted" style="margin-top:24px">Status: ${payment.status}. Generated from ContriTrack payment records. This is a payment receipt, not a GST tax invoice.</p>
</div></body></html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `contritrack-invoice-${payment.razorpayOrderId}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

interface WorkspaceChoice {
  id: string;
  name: string;
}

interface WorkspacePlanSummary {
  plan: WorkspacePlanName;
  planName: string;
  currentUserRole: string;
  memberCount: number;
  memberLimit: number;
  aiGenerationsUsed: number;
  aiGenerationsLimit: number;
  periodEndsAt: string;
  pendingRequest: { requestedPlan: string; requestedAt: Date | string } | null;
}

function UpgradeForm() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const searchParams = useSearchParams();
  const planParameter = searchParams.get("plan");
  const initialPlan = planParameter === "INSTITUTION" ? "INSTITUTION" : "TEAM";
  const [workspaces, setWorkspaces] = useState<WorkspaceChoice[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [requestedPlan, setRequestedPlan] = useState<"TEAM" | "INSTITUTION">(initialPlan);
  const [summary, setSummary] = useState<WorkspacePlanSummary | null>(null);
  const [institutionName, setInstitutionName] = useState("");
  const [institutionWebsite, setInstitutionWebsite] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) return;
    let active = true;
    void fetchUserWorkspaces(user.uid).then((result) => {
      if (!active) return;
      if (result.success && result.workspaces) {
        const options = result.workspaces.map((workspace) => ({ id: workspace.id, name: workspace.name }));
        setWorkspaces(options);
        setWorkspaceId((current) => current || options[0]?.id || "");
      } else {
        setError(result.error || "Could not load your workspaces.");
      }
      setLoading(false);
    }).catch(() => {
      if (active) {
        setError("Could not load your workspaces.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [authLoading, user]);

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    void getWorkspacePlanSummary(workspaceId).then((result) => {
      if (active && result.success) setSummary(result as WorkspacePlanSummary);
      if (active && !result.success) setError(result.error || "Could not load plan details.");
    });
    return () => { active = false; };
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return;
    let active = true;
    setPaymentsLoading(true);
    void getWorkspacePaymentsAction(workspaceId)
      .then((result) => {
        if (!active) return;
        if (result.success && result.payments) setPayments(result.payments);
        setPaymentsLoading(false);
      })
      .catch(() => {
        if (active) setPaymentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId]);

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceId) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    const result = await requestWorkspacePlanUpgrade({
      workspaceId,
      requestedPlan,
      institutionName: requestedPlan === "INSTITUTION" ? institutionName : undefined,
      institutionWebsite: requestedPlan === "INSTITUTION" ? institutionWebsite : undefined,
    });
    if (result.success) {
      setMessage(result.message || "Request submitted for review.");
      const refreshed = await getWorkspacePlanSummary(workspaceId);
      if (refreshed.success) setSummary(refreshed as WorkspacePlanSummary);
    } else {
      setError(result.error || "Could not submit the request.");
    }
    setSubmitting(false);
  }

  async function startCheckout(test: boolean) {
    if (!workspaceId || !user) return;
    setPaying(true);
    setPaymentError("");
    setPaymentMessage("");

    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, plan: requestedPlan, test }),
      });
      const orderData = await orderRes.json();
      if (!orderData.success) {
        setPaymentError(orderData.error || "Could not create the payment order.");
        setPaying(false);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setPaymentError("Could not load the payment gateway. Check your connection and try again.");
        setPaying(false);
        return;
      }

      const checkout = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "ContriTrack",
        description: `${orderData.planLabel} plan${orderData.isTestPurchase ? " - Rs 1 test purchase" : ""}`,
        order_id: orderData.orderId,
        theme: { color: "#F2C1A3" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setPaymentMessage(
                `Payment verified - ${verifyData.planType} plan activated for this workspace. A webhook confirmation is also recorded server-side.`
              );
              const refreshed = await getWorkspacePlanSummary(workspaceId);
              if (refreshed.success) setSummary(refreshed as WorkspacePlanSummary);
              const refreshedPayments = await getWorkspacePaymentsAction(workspaceId);
              if (refreshedPayments.success && refreshedPayments.payments) setPayments(refreshedPayments.payments);
            } else {
              setPaymentError(verifyData.error || "Payment verification failed. Contact support if money was deducted.");
            }
          } catch {
            setPaymentError("Payment verification failed due to a network error. Contact support if money was deducted.");
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      });
      checkout.open();
    } catch {
      setPaymentError("Could not start the checkout. Please try again.");
      setPaying(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#11121b] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[#c5c2ce] hover:text-[#F2C1A3]">
          <ArrowLeft size={15} aria-hidden="true" /> Back to workspace
        </Link>
        <header className="mt-10 border-b border-white/10 pb-7">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#F2C1A3]">Workspace plans</p>
          <h1 className="mt-2 text-3xl font-serif sm:text-4xl">Upgrade your workspace plan</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a6a4b1]">Pay securely with Razorpay (UPI, cards, netbanking) for instant activation. The administrator-approval path remains available for beta access without payment.</p>
        </header>

        {authLoading || Boolean(user && loading) ? (
          <div className="flex items-center gap-3 py-12 text-sm text-[#a6a4b1]"><Loader2 className="animate-spin" size={18} /> Loading workspaces…</div>
        ) : !user ? (
          <p className="mt-8 text-sm text-[#c5c2ce]">Sign in to request access for a workspace. <Link className="text-[#F2C1A3] underline" href="/auth?mode=login">Log in</Link></p>
        ) : workspaces.length === 0 ? (
          <p className="mt-8 text-sm text-[#c5c2ce]">Create or join a workspace first, then return here to request an upgrade.</p>
        ) : (
          <form onSubmit={handleRequest} className="mt-8 space-y-7">
            <label className="block text-xs text-[#c5c2ce]">
              Workspace
              <select value={workspaceId} onChange={(event) => { setSummary(null); setWorkspaceId(event.target.value); }} className="mt-2 min-h-11 w-full rounded-lg border border-white/10 bg-[#181a26] px-3 text-sm text-white outline-none focus:border-[#F2C1A3]/60">
                {workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
              </select>
            </label>

            {summary && (
              <div className="grid gap-3 border-y border-white/10 py-4 text-xs sm:grid-cols-3">
                <p><span className="block text-[#857C91]">Current plan</span><strong className="mt-1 block text-white">{summary.planName}</strong></p>
                <p><span className="block text-[#857C91]">Members</span><strong className="mt-1 block text-white">{summary.memberCount} / {summary.memberLimit}</strong></p>
                <p><span className="block text-[#857C91]">AI this semester</span><strong className="mt-1 block text-white">{summary.aiGenerationsUsed} / {summary.aiGenerationsLimit}</strong></p>
                {summary.periodEndsAt && summary.plan !== "FREE" && (
                  <p><span className="block text-[#857C91]">Valid until</span><strong className="mt-1 block text-white">{new Date(summary.periodEndsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong></p>
                )}
              </div>
            )}

            {summary?.currentUserRole !== "Owner" && (
              <p className="rounded-lg border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs text-amber-100">Only the workspace owner can submit a plan request.</p>
            )}
            {summary?.pendingRequest && (
              <p className="rounded-lg border border-[#F2C1A3]/20 bg-[#F2C1A3]/[0.05] p-3 text-xs text-[#F8CCAA]">A {summary.pendingRequest.requestedPlan} request is already awaiting administrator review.</p>
            )}

            {/* Instant payment path (owner only) */}
            {summary?.currentUserRole === "Owner" && (
              <div className="rounded-xl border border-[#F2C1A3]/25 bg-[#F2C1A3]/[0.03] p-5 space-y-3">
                <p className="flex items-center gap-2 text-xs font-medium text-white">
                  <CreditCard size={14} className="text-[#F2C1A3]" /> Pay now and activate instantly
                </p>
                <p className="text-[11px] leading-5 text-[#a6a4b1]">
                  Secure Razorpay checkout. The plan activates for six months as soon as the payment is verified.
                  Billed once per semester (6 months) — not monthly, and never auto-charged. Team launch pricing
                  (₹199 / $2) runs until {TEAM_LAUNCH_END_LABEL}, then returns to ₹449 / $5 automatically. Renew anytime from
                  this page; renewing early extends your plan from its current expiry, so no paid days are lost.
                  We email you 7 days and 1 day before expiry, and every plan includes a 7-day grace period after
                  expiry with limits kept. After grace the workspace returns to the Free plan; your data is kept.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void startCheckout(false)}
                    disabled={paying || !workspaceId}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] px-5 text-xs font-bold text-[#12131e] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {paying ? <Loader2 className="animate-spin" size={14} /> : <CreditCard size={14} />}
                    Pay ₹{getPlanPrices(requestedPlan).inr} for {WORKSPACE_PLANS[requestedPlan].label}
                  </button>
                  <button
                    type="button"
                    onClick={() => void startCheckout(true)}
                    disabled={paying || !workspaceId}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] font-medium text-[#c5c2ce] transition hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    title={isAdmin ? "Founder live test: pays ₹1 on the live key and activates the selected plan — refund it from Admin → Plans afterwards" : "Only works with Razorpay test keys (live ₹1 tests are founder-only)"}
                  >
                    {isAdmin ? "Founder live test ₹1" : "Test purchase ₹1"}
                  </button>
                </div>
                {paymentMessage && <p role="status" className="text-xs text-emerald-300">{paymentMessage}</p>}
                {paymentError && <p role="alert" className="text-xs text-rose-300">{paymentError}</p>}
              </div>
            )}

            <fieldset disabled={summary?.currentUserRole !== "Owner" || Boolean(summary?.pendingRequest)} className="space-y-4 disabled:opacity-60">
              <legend className="text-xs font-medium text-white">Or request administrator approval</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["TEAM", "INSTITUTION"] as const).map((plan) => (
                  <label key={plan} className={`cursor-pointer rounded-lg border p-4 transition-colors ${requestedPlan === plan ? "border-[#F2C1A3]/70 bg-[#F2C1A3]/[0.06]" : "border-white/10 hover:border-white/20"}`}>
                    <input type="radio" name="plan" value={plan} checked={requestedPlan === plan} onChange={() => setRequestedPlan(plan)} className="sr-only" />
                    <span className="flex items-center justify-between gap-2 text-sm font-medium">{WORKSPACE_PLANS[plan].label}<span className="font-serif text-lg">{getPlanPrices(plan).launchActive && (
                      <s className="mr-1 font-sans text-[11px] text-[#a6a4b1]">${getPlanPrices(plan).listUsd}</s>
                    )}${getPlanPrices(plan).usd}<span className="mx-1 font-sans text-[10px] text-[#a6a4b1]">/</span>{getPlanPrices(plan).launchActive && (
                      <s className="mr-1 font-sans text-[11px] text-[#a6a4b1]">₹{getPlanPrices(plan).listInr}</s>
                    )}₹{getPlanPrices(plan).inr}<small className="ml-1 font-sans text-[10px] text-[#a6a4b1]">per workspace / semester{getPlanPrices(plan).launchActive ? ` · launch offer ends ${TEAM_LAUNCH_END_LABEL}` : ""}</small></span></span>
                    <span className="mt-2 block text-xs text-[#a6a4b1]">{WORKSPACE_PLANS[plan].minimumMemberCount}–{WORKSPACE_PLANS[plan].memberLimit} members · {WORKSPACE_PLANS[plan].aiGenerationsPerSemester} AI generations / semester</span>
                  </label>
                ))}
              </div>

              {requestedPlan === "INSTITUTION" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs text-[#c5c2ce]">Institution name<input required value={institutionName} onChange={(event) => setInstitutionName(event.target.value)} maxLength={160} className="mt-2 min-h-11 w-full rounded-lg border border-white/10 bg-[#181a26] px-3 text-sm text-white outline-none focus:border-[#F2C1A3]/60" /></label>
                  <label className="block text-xs text-[#c5c2ce]">Official HTTPS website<input required type="url" placeholder="https://institution.edu" value={institutionWebsite} onChange={(event) => setInstitutionWebsite(event.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-white/10 bg-[#181a26] px-3 text-sm text-white outline-none focus:border-[#F2C1A3]/60" /></label>
                </div>
              )}

              <button type="submit" disabled={submitting || !workspaceId} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#F2C1A3] px-5 text-sm font-semibold text-[#12131e] transition-colors hover:bg-[#F8CCAA] disabled:cursor-not-allowed disabled:opacity-50">
                {submitting ? <Loader2 className="animate-spin" size={15} /> : <CheckCircle2 size={15} />}
                {submitting ? "Submitting request…" : "Request approval"}
              </button>
            </fieldset>

            {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          </form>
        )}

        {/* Payment history & invoices */}
        {user && workspaceId && (
          <section className="mt-14 border-t border-white/10 pt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-serif">Payment history &amp; invoices</h2>
              {paymentsLoading && <Loader2 className="animate-spin text-[#F2C1A3]" size={15} />}
            </div>
            <p className="mt-1 text-xs text-[#a6a4b1]">Every Razorpay transaction recorded for this workspace.</p>

            {payments.length === 0 ? (
              <p className="mt-6 text-sm text-[#a6a4b1]">No payments yet for this workspace.</p>
            ) : (
              <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-white/[0.03] font-mono text-[10px] uppercase tracking-wider text-[#a6a4b1]">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-white/[0.02] transition">
                        <td className="px-4 py-3 font-mono text-[10px] text-[#c5c2ce]">{payment.razorpayOrderId}</td>
                        <td className="px-4 py-3 text-white">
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
                          {payment.status === "PAID" || payment.status === "REFUNDED" ? (
                            <button
                              type="button"
                              onClick={() => downloadInvoice(payment)}
                              className="rounded-full border border-white/15 px-3 py-1 text-[10px] text-white hover:border-[#F2C1A3]/50 hover:text-[#F2C1A3]"
                            >
                              Download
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
        )}
      </div>
    </main>
  );
}

export default function UpgradePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#11121b] px-5 py-16 text-center text-sm text-[#a6a4b1]">Loading plan request…</main>}>
      <UpgradeForm />
    </Suspense>
  );
}
