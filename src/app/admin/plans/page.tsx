"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Loader2, RefreshCw, X } from "lucide-react";
import { getPendingWorkspacePlanRequests, reviewWorkspacePlanRequest } from "@/app/actions/plan-actions";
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
      </div>
    </main>
  );
}
