"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
  GraduationCap, 
  GitPullRequest, 
  BrainCircuit, 
  Zap, 
  ShieldCheck, 
  ArrowLeft, 
  Users, 
  Layers, 
  GitCommit, 
  Award, 
  Plus, 
  CheckCircle2, 
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { 
  fetchAcademicHubBySlugAction, 
  joinAcademicHubAction, 
  linkWorkspaceToHubAction,
  updateAcademicHubMemberRoleAction,
  syncAcademicHubRosterAction,
  recordAcademicHubReportExportAction,
  AcademicHubDetails 
} from "@/app/actions/academic-hub-actions";
import { useAuth } from "@/context/AuthContext";
import { fetchUserWorkspaces } from "@/app/actions/team-actions";

const ICON_MAP: Record<string, React.ElementType> = {
  GraduationCap,
  GitPullRequest,
  BrainCircuit,
  Zap,
  ShieldCheck
};

interface WorkspaceItem {
  id: string;
  name: string;
}

interface UserWorkspacesResponse {
  success: boolean;
  workspaces?: WorkspaceItem[];
  error?: string;
}

export default function HubDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) || "capstone";
  const { user } = useAuth();

  const [hub, setHub] = useState<AcademicHubDetails | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>("overview");

  // User Workspaces modal state for linking workspace
  const [userWorkspaces, setUserWorkspaces] = useState<WorkspaceItem[]>([]);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState<boolean>(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [projectNameInput, setProjectNameInput] = useState<string>("");
  const [isLinking, setIsLinking] = useState<boolean>(false);
  const [joining, setJoining] = useState<boolean>(false);
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null);
  const [hubError, setHubError] = useState("");
  const [hubNotice, setHubNotice] = useState("");
  const [rosterSyncing, setRosterSyncing] = useState(false);

  useEffect(() => {
    let isSubscribed = true;

    fetchAcademicHubBySlugAction(slug, user?.uid).then((res) => {
      if (isSubscribed) {
        setHub(res);
        setIsLoading(false);
      }
    });

    if (user?.uid) {
      fetchUserWorkspaces(user.uid).then((res: UserWorkspacesResponse) => {
        if (isSubscribed && res.success && res.workspaces) {
          setUserWorkspaces(res.workspaces);
          if (res.workspaces.length > 0) {
            setSelectedWorkspaceId(res.workspaces[0].id);
            setProjectNameInput(res.workspaces[0].name);
          }
        }
      });
    }

    return () => {
      isSubscribed = false;
    };
  }, [slug, user]);

  const handleJoinHub = async () => {
    if (!user?.uid || !hub) {
      router.push("/auth");
      return;
    }
    setJoining(true);
    setHubError("");
    const res = await joinAcademicHubAction(hub.id);
    if (res.success) {
      setHub((prev) => prev ? ({
        ...prev,
        isMember: true,
        memberCount: prev.memberCount + 1
      }) : null);
    } else {
      setHubError(res.error || "Could not join this hub.");
    }
    setJoining(false);
  };

  const handleMemberRoleChange = async (targetUserId: string, role: string) => {
    if (!hub) return;
    setRoleUpdating(targetUserId);
    setHubError("");
    const result = await updateAcademicHubMemberRoleAction(hub.id, targetUserId, role);
    if (result.success) {
      setHubNotice("Member role updated and recorded in the hub audit log.");
      setHub((current) => current ? ({
        ...current,
        members: current.members.map((member) => member.userId === targetUserId ? { ...member, role } : member),
      }) : null);
      const refreshedHub = await fetchAcademicHubBySlugAction(slug);
      setHub(refreshedHub);
    } else {
      setHubError(result.error || "Could not update this member's role.");
    }
    setRoleUpdating(null);
  };

  const handleRosterSync = async () => {
    if (!hub) return;
    setRosterSyncing(true);
    setHubError("");
    setHubNotice("");
    const result = await syncAcademicHubRosterAction(hub.id);
    if (result.success) {
      setHubNotice(`Roster synced: ${result.added} added, ${result.removed} removed across ${result.workspaceCount} active institution workspaces.`);
      const refreshedHub = await fetchAcademicHubBySlugAction(slug);
      setHub(refreshedHub);
    } else {
      setHubError(result.error || "Could not sync the institution roster.");
    }
    setRosterSyncing(false);
  };

  const handleLinkWorkspace = async () => {
    if (!selectedWorkspaceId || !projectNameInput.trim() || !hub) return;
    setIsLinking(true);
    const res = await linkWorkspaceToHubAction(hub.id, selectedWorkspaceId, projectNameInput);
    if (res.success) {
      setIsLinkModalOpen(false);
      fetchAcademicHubBySlugAction(slug, user?.uid).then((res) => setHub(res));
    }
    setIsLinking(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#12131e] flex flex-col items-center justify-center gap-3 text-white">
        <div className="w-8 h-8 rounded-full border-2 border-[#CD9FA0] border-t-transparent animate-spin" />
        <span className="text-xs font-mono text-[#8e94a0]">Loading Academic Hub Details...</span>
      </div>
    );
  }

  if (!hub) {
    return (
      <div className="min-h-screen bg-[#12131e] flex flex-col items-center justify-center gap-4 text-white">
        <h1 className="text-2xl font-serif">Academic Hub Not Found</h1>
        <Link href="/hubs" className="text-xs font-mono text-[#F2C1A3] hover:underline">
          ← Return to Hubs Directory
        </Link>
      </div>
    );
  }

  if (hub.accessRestricted) {
    return (
      <main className="min-h-screen bg-[#12131e] px-6 py-16 text-white">
        <section className="mx-auto max-w-xl border-y border-white/10 py-10">
          <p className="text-[10px] uppercase tracking-widest text-[#F2C1A3]">Verified institution hub</p>
          <h1 className="mt-3 text-3xl font-serif">{hub.name}</h1>
          <p className="mt-3 text-sm text-[#a6a4b1]">{hub.institution}</p>
          <p className="mt-5 text-sm leading-6 text-[#c5c2ce]">Project details and faculty reports are limited to approved hub members and members of linked institution workspaces. Ask your institution workspace owner to invite you.</p>
          <Link href={user ? "/dashboard" : "/auth?mode=login"} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#F2C1A3] px-5 text-sm font-semibold text-[#12131e] hover:bg-[#F8CCAA]">
            {user ? "Open workspace" : "Sign in"}
          </Link>
        </section>
      </main>
    );
  }

  const IconComp = ICON_MAP[hub.icon] || GraduationCap;

  const canReviewFacultyData = hub.canManageMembers || hub.memberRole === "FACULTY";
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "projects", label: `Linked workspaces (${hub.projectCount})` },
    { id: "activity", label: "Repository activity" },
    ...(canReviewFacultyData ? [{ id: "faculty_reports", label: "Faculty report" }] : []),
  ];
  const recentCommits = hub.projects
    .flatMap((project) => (project.repository?.commits || []).map((commit) => ({ project, commit })))
    .sort((left, right) => new Date(right.commit.authoredAt).getTime() - new Date(left.commit.authoredAt).getTime())
    .slice(0, 25);

  const handleDownloadFacultyReport = async () => {
    const auditResult = await recordAcademicHubReportExportAction(hub.id);
    if (!auditResult.success) {
      setHubError(auditResult.error || "Could not record the faculty report export.");
      return;
    }
    const csvCell = (value: string | number) => {
      const text = String(value).replace(/[\r\n]/g, " ");
      const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows: Array<Array<string | number>> = [
      ["Institution", hub.institution],
      ["Hub", hub.name],
      ["Category", hub.type],
      ["Verified members", hub.memberCount],
      ["Linked workspaces", hub.projectCount],
      ["Commits", hub.totalCommits],
      ["Lines changed", hub.totalLinesChanged],
      ["Average repository fairness", hub.averageFairness ?? "Not available"],
      [],
      ["Workspace", "Members", "Tasks", "Repository"],
      ...hub.projects.map((project) => [
        project.projectName,
        project.workspace?.members?.length || 0,
        project.workspace?.tasks?.length || 0,
        project.repository?.name || "Not linked",
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const objectUrl = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const downloadLink = document.createElement("a");
    downloadLink.href = objectUrl;
    downloadLink.download = `${hub.institution.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${hub.type}-report.csv`;
    downloadLink.click();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#12131e] via-[#16182c] to-[#12131e] text-white relative overflow-hidden font-sans pb-24">
      
      {/* Visual Glows */}
      <div className="absolute top-0 left-[50%] -translate-x-1/2 w-[800px] h-[300px] rounded-full bg-[#CD9FA0]/[0.08] blur-[150px] pointer-events-none" />

      {/* HEADER */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-[#12131e]/85 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/hubs" className="flex items-center gap-2 text-xs font-mono text-[#8e94a0] hover:text-white transition">
            <ArrowLeft size={14} />
            <span>All Hubs</span>
          </Link>
          <span className="text-white/20">|</span>
          <span className="text-xs font-mono text-[#F2C1A3] font-semibold">{hub.name}</span>
        </div>

        <div className="flex items-center gap-3">
          {hub.canManageMembers && (
            <button
              onClick={() => setIsLinkModalOpen(true)}
              className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.05] hover:bg-[#CD9FA0]/20 border border-white/10 hover:border-[#CD9FA0]/50 text-xs font-mono text-white transition-all cursor-pointer"
            >
              <Plus size={13} className="text-[#F2C1A3]" />
              <span>Link Workspace</span>
            </button>
          )}
          
          <button
            onClick={handleJoinHub}
            disabled={hub.isMember || joining}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-mono transition-all cursor-pointer ${
              hub.isMember
                ? "bg-[#CD9FA0]/20 text-[#F8CCAA] border border-[#CD9FA0]/50"
                : "bg-[#F2C1A3] hover:bg-[#F8CCAA] text-[#12131e] font-semibold"
            }`}
          >
            <CheckCircle2 size={13} />
            <span>{hub.isMember ? "Joined Member" : joining ? "Joining..." : "Join Hub"}</span>
          </button>
        </div>
      </header>

      {/* HERO BANNER WITH HUB CUSTOMIZATION */}
      <section className="max-w-6xl mx-auto px-6 pt-10 pb-8">
        <div className={`p-8 md:p-12 rounded-3xl border border-white/[0.08] bg-gradient-to-r ${hub.bannerGradient} backdrop-blur-xl flex flex-col gap-6 shadow-2xl relative overflow-hidden`}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10 text-[#F2C1A3]">
                <IconComp size={32} />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[#F8CCAA]">
                  {hub.institution}
                </span>
                <h1 className="text-2xl md:text-4xl font-serif text-white font-light tracking-tight mt-2">
                  {hub.name}
                </h1>
              </div>
            </div>
          </div>

          <p className="text-slate-300 text-sm md:text-base font-light max-w-3xl leading-relaxed">
            {hub.description}
          </p>

          {/* Aggregated Real DB Stats (NO HARDCODED FALLBACKS) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-white/[0.08]">
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
              <span className="text-[10px] font-mono text-[#8e94a0] uppercase tracking-widest">Active Members</span>
              <div className="text-xl font-serif text-white mt-1 flex items-center gap-2">
                <Users size={16} className="text-[#F2C1A3]" />
                <span>{hub.memberCount}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
              <span className="text-[10px] font-mono text-[#8e94a0] uppercase tracking-widest">Linked Projects</span>
              <div className="text-xl font-serif text-white mt-1 flex items-center gap-2">
                <Layers size={16} className="text-[#F2C1A3]" />
                <span>{hub.projectCount}</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
              <span className="text-[10px] font-mono text-[#8e94a0] uppercase tracking-widest">Commits Logged</span>
              <div className="text-xl font-serif text-white mt-1 flex items-center gap-2">
                <GitCommit size={16} className="text-[#F2C1A3]" />
                {hub.projectCount === 0 ? (
                  <span className="text-xs text-[#CD9FA0] font-mono">0 (Link Repo)</span>
                ) : (
                  <span>{hub.totalCommits}</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
              <span className="text-[10px] font-mono text-[#8e94a0] uppercase tracking-widest">Avg Fairness Score</span>
              <div className="text-xl font-serif text-white mt-1 flex items-center gap-2">
                <Award size={16} className="text-[#F2C1A3]" />
                {hub.averageFairness === null ? (
                  <span className="text-xs text-[#F2C1A3] font-mono">N/A (No Repos)</span>
                ) : (
                  <span>{hub.averageFairness}%</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {hub.canManageMembers && (
        <section className="max-w-6xl mx-auto px-6 mb-8">
          <div className="border-y border-white/[0.08] py-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Institution administration</p>
                <h2 className="mt-1 text-lg font-serif">Member roles</h2>
              </div>
              <p className="text-xs text-[#8e94a0]">Faculty-only oversight reports are hidden from student roles.</p>
            </div>
            <button
              onClick={() => void handleRosterSync()}
              disabled={rosterSyncing}
              className="mb-4 min-h-10 rounded-full border border-white/10 px-4 text-xs text-white hover:border-[#F2C1A3]/50 disabled:opacity-50"
            >
              {rosterSyncing ? "Syncing roster…" : "Sync active workspace rosters"}
            </button>
            {hub.members.map((member) => (
              <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] py-3 text-xs">
                <div>
                  <p className="text-white">{member.fullName}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-[#8e94a0]">{member.userId}</p>
                </div>
                <select
                  value={member.role}
                  disabled={roleUpdating === member.userId}
                  onChange={(event) => void handleMemberRoleChange(member.userId, event.target.value)}
                  aria-label={`Role for ${member.fullName}`}
                  className="min-h-9 rounded-md border border-white/10 bg-[#181a26] px-3 text-xs text-white disabled:opacity-50"
                >
                  {["STUDENT", "FACULTY", "MENTOR", "HUB_ADMIN"].map((role) => <option key={role} value={role}>{role.replace("_", " ")}</option>)}
                </select>
              </div>
            ))}
            {hub.auditLogs.length > 0 && (
              <div className="mt-5 border-t border-white/[0.06] pt-4">
                <h3 className="text-xs font-medium text-white">Recent institution audit</h3>
                <div className="mt-2 space-y-2">
                  {hub.auditLogs.slice(0, 10).map((log) => (
                    <div key={log.id} className="flex flex-wrap justify-between gap-2 text-[10px] text-[#8e94a0]">
                      <span>{log.eventType.replaceAll("_", " ").toLowerCase()} · {log.actorUserId}</span>
                      <time dateTime={new Date(log.createdAt).toISOString()}>{new Date(log.createdAt).toLocaleString()}</time>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {hubError && <p role="alert" className="mt-3 text-xs text-rose-300">{hubError}</p>}
            {hubNotice && <p role="status" className="mt-3 text-xs text-emerald-300">{hubNotice}</p>}
            <Link href="/feedback" className="mt-4 inline-flex text-xs text-[#F2C1A3] underline underline-offset-4">Contact ContriTrack support</Link>
          </div>
        </section>
      )}

      {/* DYNAMIC TABS NAVIGATION */}
      <section className="max-w-6xl mx-auto px-6 mb-8">
        <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-mono whitespace-nowrap transition-all cursor-pointer ${
                activeTab === t.id
                  ? "bg-[#CD9FA0]/20 text-[#F8CCAA] border border-[#CD9FA0]/50 font-semibold"
                  : "text-white/60 hover:text-white hover:bg-white/[0.03]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Live hub data */}
      <section className="max-w-6xl mx-auto px-6">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 p-6 rounded-3xl border border-white/[0.08] bg-[#1b1c2b]/70 backdrop-blur-xl flex flex-col gap-4">
              <h3 className="text-lg font-serif font-light text-white">About this hub</h3>
              <p className="text-xs text-slate-300 font-light leading-relaxed">
                {hub.description}
              </p>
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex flex-col gap-2 mt-2">
                <span className="text-xs font-mono text-[#F2C1A3]">Shared data</span>
                <span className="text-xs text-slate-400 font-light">Only workspaces explicitly linked by their owner appear in this verified hub. Student members see only their own linked workspace data; faculty access is assigned by the hub administrator.</span>
              </div>
            </div>

            <div className="p-6 rounded-3xl border border-white/[0.08] bg-[#1b1c2b]/70 backdrop-blur-xl flex flex-col gap-4">
              <h3 className="text-lg font-serif font-light text-white">Hub Governance</h3>
              <div className="flex flex-col gap-3 text-xs text-slate-300 font-light">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                  <span className="text-slate-400 font-mono">Institution</span>
                  <span className="text-white font-mono">{hub.institution}</span>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.05]">
                  <span className="text-slate-400 font-mono">Hub Type</span>
                  <span className="text-[#F8CCAA] font-mono capitalize">{hub.type.replace("_", " ")}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono">Access Barrier</span>
                  <span className="text-emerald-400 font-mono">Verified institution</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="border-y border-white/[0.08]">
            <div className="flex items-end justify-between gap-4 py-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#F2C1A3]">GitHub sync</p>
                <h3 className="mt-1 text-lg font-serif">Recent repository activity</h3>
              </div>
              <span className="text-xs text-[#8e94a0]">{recentCommits.length} recent commits</span>
            </div>
            {recentCommits.length === 0 ? (
              <p className="border-t border-white/[0.06] py-8 text-sm text-[#a6a4b1]">No commits are available from the repositories linked to this hub yet.</p>
            ) : recentCommits.map(({ project, commit }) => (
              <div key={`${project.id}-${commit.id}`} className="grid gap-1 border-t border-white/[0.06] py-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center">
                <div>
                  <p className="text-sm text-white">{commit.message}</p>
                  <p className="mt-1 text-xs text-[#a6a4b1]">{commit.authorName} · {project.projectName}</p>
                </div>
                <time className="text-xs text-[#8e94a0] sm:text-right" dateTime={new Date(commit.authoredAt).toISOString()}>{new Date(commit.authoredAt).toLocaleString()}</time>
              </div>
            ))}
          </div>
        )}

        {activeTab === "faculty_reports" && canReviewFacultyData && (
          <div className="border-y border-white/[0.08] py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#F2C1A3]">Verified workspace data</p>
                <h3 className="mt-1 text-lg font-serif">Faculty summary</h3>
                <p className="mt-2 max-w-2xl text-xs leading-5 text-[#a6a4b1]">This export includes only workspaces explicitly linked to this hub and the repository telemetry currently available in ContriTrack.</p>
              </div>
              <button onClick={() => void handleDownloadFacultyReport()} className="min-h-10 rounded-full bg-[#F2C1A3] px-4 text-xs font-semibold text-[#12131e] hover:bg-[#F8CCAA]">Download CSV report</button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              {[
                ["Members", hub.memberCount],
                ["Workspaces", hub.projectCount],
                ["Commits", hub.totalCommits],
                ["Lines changed", hub.totalLinesChanged],
              ].map(([label, value]) => <div key={label} className="border-t border-white/10 py-3"><p className="text-[10px] uppercase text-[#8e94a0]">{label}</p><p className="mt-1 text-xl font-serif text-white">{value}</p></div>)}
            </div>
          </div>
        )}

        {/* LINKED PROJECTS TAB (COMMON FOR ALL HUBS) */}
        {activeTab === "projects" && (
          <div className="flex flex-col gap-4">
            {hub.projects.length === 0 ? (
              <div className="p-12 text-center rounded-3xl border border-white/[0.08] bg-[#1b1c2b]/50 flex flex-col items-center gap-3">
                <Layers size={24} className="text-[#F2C1A3]" />
                <h3 className="text-base font-serif text-white">No Workspaces Linked to {hub.name} Yet</h3>
                <p className="text-xs text-slate-400 font-light max-w-md leading-relaxed">
                  When you link your ContriTrack workspace, real GitHub commits, PR resolution times, and team workload fairness scores will sync automatically into this hub.
                </p>
                <button
                  onClick={() => setIsLinkModalOpen(true)}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-[#F2C1A3] text-[#12131e] text-xs font-mono font-semibold hover:bg-[#F8CCAA] transition-all cursor-pointer"
                >
                  Link Your Workspace Now
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {hub.projects.map((p) => (
                  <div key={p.id} className="p-6 rounded-3xl border border-white/[0.08] bg-[#1b1c2b]/70 backdrop-blur-xl flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-base font-serif font-light text-white">{p.projectName}</h4>
                      <span className="text-[10px] font-mono text-[#F2C1A3] px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10">
                        Linked Project
                      </span>
                    </div>
                    {p.description && <p className="text-xs text-slate-300 font-light">{p.description}</p>}
                    <div className="pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs font-mono text-[#8e94a0]">
                      <span>Members: {p.workspace?.members?.length || 1}</span>
                      <Link href="/dashboard" className="text-[#F2C1A3] hover:underline flex items-center gap-1">
                        <span>Open Workspace</span>
                        <ExternalLink size={11} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* LINK WORKSPACE MODAL */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md p-6 rounded-3xl border border-white/10 bg-[#16182c] text-white flex flex-col gap-4 shadow-2xl"
          >
            <h3 className="text-lg font-serif font-light text-white">Link Workspace to {hub.name}</h3>
            <p className="text-xs text-slate-300 font-light">
              Connect one of your ContriTrack workspaces to share commit telemetry and workload fairness stats in this Academic Hub.
            </p>

            {userWorkspaces.length === 0 ? (
              <p className="text-xs text-[#CD9FA0]">No active workspaces found. Please create a workspace on the main dashboard first.</p>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400">Select Workspace</label>
                  <select
                    value={selectedWorkspaceId}
                    onChange={(e) => {
                      setSelectedWorkspaceId(e.target.value);
                      const found = userWorkspaces.find(w => w.id === e.target.value);
                      if (found) setProjectNameInput(found.name);
                    }}
                    className="p-2.5 rounded-xl bg-[#131424] border border-white/15 text-xs text-white focus:outline-none focus:border-[#CD9FA0]"
                  >
                    {userWorkspaces.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400">Project Public Name</label>
                  <input
                    type="text"
                    value={projectNameInput}
                    onChange={(e) => setProjectNameInput(e.target.value)}
                    className="p-2.5 rounded-xl bg-[#131424] border border-white/15 text-xs text-white focus:outline-none focus:border-[#CD9FA0]"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
              <button
                onClick={() => setIsLinkModalOpen(false)}
                className="px-4 py-1.5 rounded-xl border border-white/10 text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleLinkWorkspace}
                disabled={isLinking || !selectedWorkspaceId}
                className="px-4 py-1.5 rounded-xl bg-[#F2C1A3] text-[#12131e] text-xs font-mono font-semibold hover:bg-[#F8CCAA] transition-all cursor-pointer"
              >
                {isLinking ? "Linking..." : "Confirm Link"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
