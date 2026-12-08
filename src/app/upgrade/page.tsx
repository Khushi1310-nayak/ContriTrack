"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { fetchUserWorkspaces } from "@/app/actions/team-actions";
import { getWorkspacePlanSummary, requestWorkspacePlanUpgrade } from "@/app/actions/plan-actions";
import { WORKSPACE_PLANS, type WorkspacePlanName } from "@/lib/workspace-plans";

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
  const { user, loading: authLoading } = useAuth();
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

  return (
    <main className="min-h-screen bg-[#11121b] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[#c5c2ce] hover:text-[#F2C1A3]">
          <ArrowLeft size={15} aria-hidden="true" /> Back to workspace
        </Link>
        <header className="mt-10 border-b border-white/10 pb-7">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#F2C1A3]">Workspace plans</p>
          <h1 className="mt-2 text-3xl font-serif sm:text-4xl">Request a plan upgrade</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a6a4b1]">Beta upgrades are reviewed and assigned by an administrator. No payment is collected yet.</p>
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
              </div>
            )}

            {summary?.currentUserRole !== "Owner" && (
              <p className="rounded-lg border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs text-amber-100">Only the workspace owner can submit a plan request.</p>
            )}
            {summary?.pendingRequest && (
              <p className="rounded-lg border border-[#F2C1A3]/20 bg-[#F2C1A3]/[0.05] p-3 text-xs text-[#F8CCAA]">A {summary.pendingRequest.requestedPlan} request is already awaiting administrator review.</p>
            )}

            <fieldset disabled={summary?.currentUserRole !== "Owner" || Boolean(summary?.pendingRequest)} className="space-y-4 disabled:opacity-60">
              <legend className="text-xs font-medium text-white">Choose a tier</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {(["TEAM", "INSTITUTION"] as const).map((plan) => (
                  <label key={plan} className={`cursor-pointer rounded-lg border p-4 transition-colors ${requestedPlan === plan ? "border-[#F2C1A3]/70 bg-[#F2C1A3]/[0.06]" : "border-white/10 hover:border-white/20"}`}>
                    <input type="radio" name="plan" value={plan} checked={requestedPlan === plan} onChange={() => setRequestedPlan(plan)} className="sr-only" />
                    <span className="flex items-center justify-between gap-2 text-sm font-medium">{WORKSPACE_PLANS[plan].label}<span className="font-serif text-lg">₹{WORKSPACE_PLANS[plan].priceInrPerSemester}<small className="ml-1 font-sans text-[10px] text-[#a6a4b1]">/ workspace / semester</small></span></span>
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
