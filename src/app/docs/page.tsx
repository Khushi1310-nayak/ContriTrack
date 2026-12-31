"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Terminal,
  Key,
  Copy,
  Check,
  RefreshCw,
  Send,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Plus,
  Trash2,
  Play,
  Activity,
  AlertTriangle,
  X,
  ShieldAlert,
  Sliders,
  CheckCircle2
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { 
  createApiKeyAction, 
  getApiKeysAction, 
  revokeApiKeyAction, 
  ApiKeyMetadata 
} from "@/app/actions/api-key-actions";
import { fetchUserWorkspaces } from "@/app/actions/team-actions";
import { runSystemDiagnosticsAction } from "@/app/actions/github-actions";
import { Workspace } from "@prisma/client";

// Technical documentation categories & sections index
const docStructure = [
  {
    category: "Release Notes",
    items: [
      { id: "Changelog", label: "Changelog" }
    ]
  },
  {
    category: "Getting Started",
    items: [
      { id: "Introduction", label: "1. Platform Overview" },
      { id: "Authentication", label: "2. Bearer Authentication" },
      { id: "Rate Limits", label: "3. Gateway Rate Limits" }
    ]
  },
  {
    category: "REST API Reference",
    items: [
      { id: "Workspaces API", label: "4. Workspaces" },
      { id: "Tasks API", label: "5. Tasks Deliverables" },
      { id: "Analytics API", label: "6. Contribution Telemetry" },
      { id: "Meetings API", label: "7. Meetings Tracker" },
      { id: "AI Insights API", label: "8. AI Intelligence & Burnout" },
      { id: "Sprint Summary API", label: "9. AI Sprint Summaries" },
      { id: "Reports Export API", label: "10. Grading & Reports Export (CSV / PDF)" },
      { id: "Academic Hubs API", label: "11. Academic Hubs Observatory" },
      { id: "Members & Presence API", label: "12. Teammate Live Presence" },
      { id: "Standups API", label: "13. Daily Standups (Discord / Slack)" },
      { id: "CI/CD Build Ingestion API", label: "14. CI/CD Build Ingestion (GitLab, Jenkins)" }
    ]
  },
  {
    category: "Ecosystem & Toolkits",
    items: [
      { id: "Webhooks", label: "15. Webhook Ingestion & Subscriptions" },
      { id: "SDK", label: "16. Node / TS SDK" },
      { id: "CLI", label: "17. Command Line Interface" },
      { id: "Database Schema", label: "18. Database Model" }
    ]
  },
  {
    category: "Security & Trust",
    items: [
      { id: "RLS", label: "19. Postgres RLS & JWT" },
      { id: "Security Scopes", label: "20. API Authorization Scopes" }
    ]
  }
];

const changelogVersions = [
  {
    version: "1.5.0",
    date: "Current — December 2026",
    current: true,
    added: [
      "Razorpay payments: Team ($5 / ₹449) and Institution ($15 / ₹1,299) per workspace/semester, invoice downloads, and an admin payments ledger with refunds.",
      "Team launch pricing (until 30 Jan 2027): ₹199 / $2 per semester (list ₹449 / $5 shown struck-through) — checkout charges the launch price server-side during the window, then reverts to list automatically; founder-only ₹1 live test purchases remain admin-gated.",
      "Real 2FA enforcement — the session cookie is withheld until the OTP challenge passes.",
      "Outgoing webhook dispatcher for task.created, task.completed, and fairness.threshold_alert events.",
      "Plan lifecycle emails: founder signup & purchase pings, buyer confirmations, and expiry reminders (7 days, 1 day, expiry, last grace day) via a daily cron.",
      "Landing-page sample Sprint Report (Jain's Fairness Index) and a public read-only demo workspace at /demo with dummy GitHub + Kanban data.",
      "Custom domain contritrack.app as the canonical site URL (metadata, sitemap, robots, emails) with Launch Llama badge verification.",
      "60-second launch film and marketing launch cards/thumbnail.",
      "Contri AI assistant — floating guide on public pages answering product questions from the FAQ knowledge base, with streaming replies, daily message limits (guests 20/day, signed-in 100/day), a monthly budget kill-switch, and hard guardrails against secrets and prompt extraction.",
      "FAQ page (/faq) — searchable animated answers across 7 categories (22 questions) with FAQPage schema, linked from the footer.",
      "Themed blog proxy — RankRoo articles at /blog re-skinned in ContriTrack's design (masthead, serif long-form type, scroll-reveal animations, own favicon).",
      "GitHub sync pagination (up to 1,000 newest commits, 500 PRs/issues/collaborators per run) with retry + parallel detail fetches and real line stats only — no estimated numbers.",
      "Meeting reminders now fire on time in production: 15-minute GitHub Actions cron + opportunistic in-app sweeps, daily Vercel backstop. AI quota-exhausted refreshes return fresh rule-based insights instead of an empty result.",
    ],
    changed: [
      "Free tier raised from 1–3 to 1–4 members (most Indian college teams are four); Team tier now starts at 5 members.",
      "INR equivalents shown alongside USD pricing for Indian student teams.",
      "Every paid plan includes a 7-day grace period after expiry; renewing early stacks from the current expiry — no paid days lost.",
      "Admin areas restricted to the founder account; careers portal made private.",
    ],
    fixed: [
      "New accounts now start with an empty workspace list (strict per-user scoping).",
      "Duplicate <footer> landmark from the sample report broke strict footer locators; colophon is now a div.",
      "Playwright CI pinned to ubuntu-24.04 with browser dependencies for reliable runs.",
    ],
  },
  {
    version: "1.4.0",
    date: "7 December 2026",
    added: [
      "Cinematic Privacy Policy and Terms of Service pages with GDPR 20-table erasure details.",
      "Centered candidate dossier modal with prev/next navigation in the careers admin.",
    ],
    changed: [
      "Security hardening: server-side Firebase auth enforcement, workspace isolation, and hardened API routes.",
      "Prisma pinned to v6.19.3; CI runner pinned to ubuntu-24.04.",
    ],
    fixed: [
      "PWA service worker switched to Network-First with automatic cache purge on deploy.",
      "SEO metadataBase configured in the root layout; legal page text clipping and contrast issues resolved.",
    ],
  },
  {
    version: "1.3.0",
    date: "18 August 2026",
    added: [
      "Developer REST API ecosystem: 9 live endpoints with ct_live_ bearer keys (SHA-256 hashed), scoped permissions, and 60 req/min rate limiting.",
      "Interactive API playground in /docs with CSV rendering for grading exports.",
      "LMS grading exports — CSV ledgers and certified, signed PDF contribution certificates.",
      "CI/CD build-event ingestion, standups feed, and outgoing webhook subscriptions.",
    ],
    changed: ["validateApiKey permission checks aligned to scoped prefixes and admin privileges."],
    fixed: [],
  },
  {
    version: "1.2.0",
    date: "15 August 2026",
    added: [
      "Academic Hubs Observatory (/hubs) with five certified hubs, project linking, and milestone leaderboards.",
      "Admin governance: atomic cascade user erasure across all 20 tables, synchronized with Firebase Auth deletion.",
      "Recruitment Center & ATS portal (/careers, /admin/careers) with resume uploads and stage transitions.",
      "Notification Center with 10-second polling, threaded replies, and SMTP email for invites and 2FA OTP.",
      "Settings vault: encrypted GDPR snapshot backups and a 30-day account-recovery grace period.",
    ],
    changed: [],
    fixed: [],
  },
  {
    version: "1.1.0",
    date: "16 July 2026",
    added: [
      "OpenRouter AI engine: LLM collaboration coaching, burnout detection, and workload-balancing recommendations.",
      "Contributor guidelines, architecture documentation, and GitHub issue/PR templates.",
    ],
    changed: ["Dashboard upgraded to consume dynamic AI recommendations and workload-balancing output."],
    fixed: [],
  },
  {
    version: "1.0.0",
    date: "10 July 2026",
    added: [
      "Initial production release of ContriTrack.",
      "GitHub OAuth integration for repository telemetry and commit monitoring.",
      "Supabase PostgreSQL schema via Prisma ORM — Workspaces, Tasks, and Metrics.",
      "Firebase Authentication: Google, GitHub, and Email/Password sign-in.",
      "Playwright end-to-end test suite.",
    ],
    changed: [],
    fixed: [],
  },
];

// Endpoint metadata structures for custom themed dropdown
interface EndpointOption {
  value: string;
  method: "GET" | "POST";
  path: string;
  label: string;
}

interface EndpointGroup {
  group: string;
  options: EndpointOption[];
}

const ENDPOINT_GROUPS: EndpointGroup[] = [
  {
    group: "Core Workspace & Deliverables",
    options: [
      { value: "GET /api/developer/workspaces", method: "GET", path: "/workspaces", label: "List workspaces & member parity" },
      { value: "GET /api/developer/tasks", method: "GET", path: "/tasks", label: "Retrieve active deliverable backlog" },
      { value: "POST /api/developer/tasks", method: "POST", path: "/tasks", label: "Create a new workspace task" },
      { value: "GET /api/developer/analytics", method: "GET", path: "/analytics", label: "Jain's Fairness & telemetry scores" },
      { value: "GET /api/developer/meetings", method: "GET", path: "/meetings", label: "Scheduled meetings & attendance" },
      { value: "POST /api/developer/meetings", method: "POST", path: "/meetings", label: "Register new retrospective sync" }
    ]
  },
  {
    group: "AI Intelligence & Burnout",
    options: [
      { value: "GET /api/developer/ai/insights", method: "GET", path: "/ai/insights", label: "Workload stress & burnout flags" },
      { value: "POST /api/developer/ai/sprint-summary", method: "POST", path: "/ai/sprint-summary", label: "Generate AI sprint wrap-up" }
    ]
  },
  {
    group: "Reports & LMS Grading",
    options: [
      { value: "GET /api/developer/reports/export-csv", method: "GET", path: "/reports/export-csv", label: "Download CSV grading ledger" },
      { value: "POST /api/developer/reports/generate-pdf", method: "POST", path: "/reports/generate-pdf", label: "Generate certified signed PDF" }
    ]
  },
  {
    group: "Academic Hubs Observatory",
    options: [
      { value: "GET /api/developer/hubs", method: "GET", path: "/hubs", label: "All 5 university research hubs" },
      { value: "GET /api/developer/hubs/capstone", method: "GET", path: "/hubs/capstone", label: "Senior Capstone hub telemetry" }
    ]
  },
  {
    group: "Team Presence & Standups",
    options: [
      { value: "GET /api/developer/members/presence", method: "GET", path: "/members/presence", label: "Live teammate active status" },
      { value: "GET /api/developer/standups", method: "GET", path: "/standups", label: "Recent standup activity feed" },
      { value: "POST /api/developer/standups", method: "POST", path: "/standups", label: "Submit Slack / Discord standup" }
    ]
  },
  {
    group: "DevOps & Webhooks",
    options: [
      { value: "POST /api/developer/ci/build-event", method: "POST", path: "/ci/build-event", label: "Ingest CI/CD build & test metrics" },
      { value: "GET /api/developer/webhooks", method: "GET", path: "/webhooks", label: "List supported event streams" },
      { value: "POST /api/developer/webhooks", method: "POST", path: "/webhooks", label: "Subscribe webhook destination URL" }
    ]
  }
];

export default function DocsPage() {
  const { user } = useAuth();
  
  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<"docs" | "console" | "diagnostics" | "support">("docs");
  const [activeSection, setActiveSection] = useState<string>("Introduction");
  
  // Search & Command Palette
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  
  // Developer Console state
  const [userWorkspaces, setUserWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [apiKeyName, setApiKeyName] = useState<string>("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(["read"]);
  const [expirationDays, setExpirationDays] = useState<number>(30);
  const [apiKeys, setApiKeys] = useState<ApiKeyMetadata[]>([]);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [isCreatingKey, setIsCreatingKey] = useState<boolean>(false);
  const [isFetchingKeys, setIsFetchingKeys] = useState<boolean>(false);
  
  // Interactive REST API Playground state
  const [playgroundKey, setPlaygroundKey] = useState<string>("");
  const [playgroundEndpoint, setPlaygroundEndpoint] = useState<string>("GET /api/developer/workspaces");
  const [playgroundResponse, setPlaygroundResponse] = useState<string>(`{\n  "info": "Provide your bearer token to execute live query against the database."\n}`);
  const [isPlayinggroundLoading, setIsPlayinggroundLoading] = useState<boolean>(false);
  const [playgroundPayload, setPlaygroundPayload] = useState<string>(`{\n  "title": "API Test Deliverable",\n  "description": "Created from live explorer docs",\n  "priority": "high"\n}`);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  
  // Custom Endpoint Dropdown State
  const [isEndpointDropdownOpen, setIsEndpointDropdownOpen] = useState<boolean>(false);
  const endpointDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (endpointDropdownRef.current && !endpointDropdownRef.current.contains(event.target as Node)) {
        setIsEndpointDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Compute currently selected endpoint metadata
  const selectedEndpointDetails = useMemo(() => {
    for (const group of ENDPOINT_GROUPS) {
      const found = group.options.find(o => o.value === playgroundEndpoint);
      if (found) return found;
    }
    return {
      value: playgroundEndpoint,
      method: (playgroundEndpoint.startsWith("POST") ? "POST" : "GET") as "GET" | "POST",
      path: playgroundEndpoint.startsWith("POST") ? playgroundEndpoint.substring(5) : playgroundEndpoint.substring(4),
      label: "Custom Target Endpoint"
    };
  }, [playgroundEndpoint]);
  
  // System Diagnostics status
  const [diagnosticProgress, setDiagnosticProgress] = useState<number>(0);
  const [isDiagnosticRunning, setIsDiagnosticRunning] = useState<boolean>(false);
  const [diagnosticLogs, setDiagnosticLogs] = useState<Array<{ name: string; status: "loading" | "pass" | "fail"; detail: string }>>([
    { name: "Firebase Authentication Gateway", status: "loading", detail: "Resolving secure user session state." },
    { name: "PostgreSQL Database Engine", status: "loading", detail: "Verifying relational transaction latency." },
    { name: "GitHub Sync Telemetry", status: "loading", detail: "Probing oauth integrations." },
    { name: "WebSocket Parity Pipeline", status: "loading", detail: "Asserting realtime stream endpoints." },
    { name: "API Rate Limiter Cluster", status: "loading", detail: "Checking memory allocation counters." }
  ]);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Keyboard shortcut listener (Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Fetch workspaces & API keys when authenticated user loads
  useEffect(() => {
    if (user) {
      // 1. Fetch user workspaces
      fetchUserWorkspaces(user.uid).then((res: { success: boolean; workspaces?: Workspace[]; error?: string }) => {
        if (res.success && res.workspaces) {
          setUserWorkspaces(res.workspaces);
          if (res.workspaces.length > 0) {
            setSelectedWorkspaceId(res.workspaces[0].id);
          }
        }
      });
    }
  }, [user]);

  // Fetch API keys whenever selected workspace changes
  useEffect(() => {
    if (user && selectedWorkspaceId) {
      Promise.resolve().then(() => {
        setIsFetchingKeys(true);
      });
      getApiKeysAction(user.uid, selectedWorkspaceId).then((res) => {
        setApiKeys(res);
        setIsFetchingKeys(false);
      });
    }
  }, [user, selectedWorkspaceId]);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    if (id === "new-key") {
      setNewlyCreatedKey(null);
    } else {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Generate a new secure database API Key
  const handleGenerateKey = async () => {
    if (!user || !apiKeyName) return;
    setIsCreatingKey(true);
    try {
      const res = await createApiKeyAction(
        user.uid,
        selectedWorkspaceId || null,
        apiKeyName,
        selectedPermissions,
        expirationDays
      );
      if (res.success && res.rawKey && res.key) {
        setNewlyCreatedKey(res.rawKey);
        setApiKeys(prev => [res.key!, ...prev]);
        setPlaygroundKey(res.rawKey); // Auto-fill in playground!
        setApiKeyName("");
      } else {
        alert(res.error || "Failed to generate API Key");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsCreatingKey(false);
    }
  };

  // Revoke an API Key
  const handleRevokeKey = async (id: string) => {
    if (!confirm("Are you absolute sure you want to revoke this API Key? It will immediately stop authenticating telemetry integrations.")) return;
    try {
      const res = await revokeApiKeyAction(id);
      if (res.success) {
        setApiKeys(prev => prev.filter(k => k.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handle endpoint selection with intelligent default payloads
  const handleEndpointSelect = (endpoint: string) => {
    setPlaygroundEndpoint(endpoint);
    if (endpoint === "POST /api/developer/tasks") {
      setPlaygroundPayload(`{\n  "title": "API Test Deliverable",\n  "description": "Created from live explorer docs",\n  "priority": "high"\n}`);
    } else if (endpoint === "POST /api/developer/ai/sprint-summary") {
      setPlaygroundPayload(`{}`);
    } else if (endpoint === "POST /api/developer/reports/generate-pdf") {
      setPlaygroundPayload(`{\n  "type": "contribution"\n}`);
    } else if (endpoint === "POST /api/developer/standups") {
      setPlaygroundPayload(`{\n  "authorName": "Khushi Nayak",\n  "accomplished": "Implemented Developer REST APIs",\n  "workingOn": "Testing live telemetry endpoints",\n  "blockers": "None"\n}`);
    } else if (endpoint === "POST /api/developer/ci/build-event") {
      setPlaygroundPayload(`{\n  "pipelineName": "GitLab CI Build",\n  "branch": "main",\n  "status": "success",\n  "testsPassed": 42,\n  "testsFailed": 0,\n  "codeCoveragePct": 94.5\n}`);
    } else if (endpoint === "POST /api/developer/webhooks") {
      setPlaygroundPayload(`{\n  "targetUrl": "https://discord.com/api/webhooks/example",\n  "eventType": "task.completed"\n}`);
    } else if (endpoint === "POST /api/developer/meetings") {
      setPlaygroundPayload(`{\n  "title": "Sprint Planning & Retrospective",\n  "platform": "meet",\n  "scheduledDate": "2026-12-15",\n  "startTime": "10:00",\n  "endTime": "10:45"\n}`);
    }
  };

  // Execute actual API calls through playground sandbox
  const handlePlaygroundSend = async () => {
    setIsPlayinggroundLoading(true);
    setResponseStatus(null);
    setPlaygroundResponse("// Connecting to API gateway pipeline...");
    
    try {
      const headers: Record<string, string> = {
        "Authorization": `Bearer ${playgroundKey}`,
        "Content-Type": "application/json"
      };
      
      let method = "GET";
      let path = "/api/developer/workspaces";

      if (playgroundEndpoint.startsWith("POST")) {
        method = "POST";
        path = playgroundEndpoint.substring(5);
      } else {
        path = playgroundEndpoint.substring(4);
      }

      const options: RequestInit = {
        method,
        headers
      };

      if (method === "POST") {
        options.body = playgroundPayload;
      }

      const res = await fetch(path, options);
      setResponseStatus(res.status);

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("text/csv") || contentType.includes("text/plain")) {
        const textData = await res.text();
        setPlaygroundResponse(textData);
      } else {
        const data = await res.json();
        setPlaygroundResponse(JSON.stringify(data, null, 2));
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to establish telemetry tunnel.";
      setPlaygroundResponse(JSON.stringify({
        success: false,
        error: "Connection Refused",
        message: errMsg
      }, null, 2));
    } finally {
      setIsPlayinggroundLoading(false);
    }
  };

  // Run Live System Diagnostics Check against PostgreSQL database & session
  const runDiagnostics = async () => {
    setIsDiagnosticRunning(true);
    setDiagnosticProgress(15);
    
    // Set loading state initially
    setDiagnosticLogs(prev => prev.map(log => ({ ...log, status: "loading" })));

    try {
      setDiagnosticProgress(45);
      const res = await runSystemDiagnosticsAction(user?.uid || null);
      setDiagnosticProgress(85);

      if (res.success && res.diagnostics) {
        setDiagnosticLogs(prev =>
          prev.map((log, idx) => {
            const item = res.diagnostics[idx];
            if (item) {
              return {
                ...log,
                status: item.status as "loading" | "pass" | "fail",
                detail: item.detail
              };
            }
            return log;
          })
        );
      }
    } catch (error) {
      console.error("Live System Diagnostics failed:", error);
      const errMsg = error instanceof Error ? error.message : "System check failed";
      setDiagnosticLogs(prev =>
        prev.map(log => ({
          ...log,
          status: "fail",
          detail: `Diagnostic execution error: ${errMsg}`
        }))
      );
    } finally {
      setDiagnosticProgress(100);
      setIsDiagnosticRunning(false);
    }
  };

  // Fuzzy search index logic
  const filteredDocItems = useMemo(() => {
    if (!searchQuery) return docStructure;
    return docStructure.map(cat => ({
      ...cat,
      items: cat.items.filter(item => 
        item.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.id.toLowerCase().includes(searchQuery.toLowerCase())
      )
    })).filter(cat => cat.items.length > 0);
  }, [searchQuery]);

  return (
    <div className="relative min-h-screen bg-[#07080b] text-[#8e94a0] overflow-x-hidden select-none flex flex-col font-sans antialiased">
      
      {/* Absolute high-end champagne/rose visual glows */}
      <div className="absolute top-[-200px] right-[-100px] w-[800px] h-[800px] rounded-full bg-[#F2C1A3]/[0.025] blur-[180px] pointer-events-none" />
      <div className="absolute bottom-[-100px] left-[-200px] w-[800px] h-[800px] rounded-full bg-[#CD9FA0]/[0.015] blur-[220px] pointer-events-none" />

      {/* DYNAMIC TOP HEADER BAR */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.04] bg-[#07080b]/80 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex items-end gap-[3px] h-6 w-6 rounded-lg bg-[#F8CCAA]/10 border border-[#F8CCAA]/20 p-1.5 justify-center">
              <span className="w-[3px] h-1.5 bg-[#CD9FA0] rounded-full"></span>
              <span className="w-[3px] h-3.5 bg-[#F2C1A3] rounded-full"></span>
              <span className="w-[3px] h-2.5 bg-[#F8CCAA] rounded-full"></span>
            </div>
            <span className="font-semibold text-white tracking-wider text-sm font-serif">
              ContriTrack <span className="text-[#F8CCAA] font-mono text-[8px] font-light border border-[#F8CCAA]/20 px-1.5 py-0.5 rounded ml-1 bg-[#F8CCAA]/5">CONSOLE</span>
            </span>
          </Link>
          <div className="h-4 w-[1px] bg-white/10 hidden md:block" />
          
          {/* Main Top Navigation Toggles */}
          <nav className="hidden md:flex items-center gap-1.5 bg-white/[0.02] border border-white/[0.05] p-1 rounded-full text-[11px] font-mono">
            <button
              onClick={() => setActiveTab("docs")}
              className={`px-4 py-1.5 rounded-full transition duration-300 cursor-pointer ${
                activeTab === "docs" ? "bg-white/10 text-white font-medium" : "text-[#8e94a0] hover:text-white"
              }`}
            >
              API Reference
            </button>
            <button
              onClick={() => setActiveTab("console")}
              className={`px-4 py-1.5 rounded-full transition duration-300 cursor-pointer ${
                activeTab === "console" ? "bg-white/10 text-white font-medium" : "text-[#8e94a0] hover:text-white"
              }`}
            >
              Developer Console
            </button>
            <button
              onClick={() => setActiveTab("diagnostics")}
              className={`px-4 py-1.5 rounded-full transition duration-300 cursor-pointer ${
                activeTab === "diagnostics" ? "bg-white/10 text-white font-medium" : "text-[#8e94a0] hover:text-white"
              }`}
            >
              Diagnostics
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {/* Instant Fuzzy Search Trigger */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-white/[0.02] border border-white/5 text-[10px] font-mono text-[#8e94a0] hover:border-white/15 transition cursor-pointer"
          >
            <Search size={12} />
            <span>Search docs...</span>
            <kbd className="bg-white/5 px-1.5 py-0.5 rounded text-[8px]">⌘K</kbd>
          </button>
          
          <button
            onClick={() => {
              setActiveTab("docs");
              setActiveSection("Changelog");
              setTimeout(() => document.getElementById("Changelog")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] text-[10px] font-mono font-bold tracking-wider hover:shadow-[0_0_18px_rgba(242,193,163,0.45)] transition cursor-pointer"
          >
            <Sparkles size={12} /> Changelog
          </button>
          
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-full bg-gradient-to-r from-[#F2C1A3]/20 to-[#F8CCAA]/20 border border-[#F8CCAA]/30 hover:border-[#F8CCAA]/50 text-white text-[10px] font-mono tracking-wider transition"
          >
            Dashboard
          </Link>
        </div>
      </header>

      {/* MOBILE TAB BAR */}
      <div className="flex md:hidden bg-white/[0.01] border-b border-white/5 p-2 justify-around text-[10px] font-mono">
        <button onClick={() => setActiveTab("docs")} className={activeTab === "docs" ? "text-[#F8CCAA]" : ""}>Docs</button>
        <button onClick={() => setActiveTab("console")} className={activeTab === "console" ? "text-[#F8CCAA]" : ""}>Console</button>
        <button onClick={() => setActiveTab("diagnostics")} className={activeTab === "diagnostics" ? "text-[#F8CCAA]" : ""}>Diagnostics</button>
        <button
          onClick={() => {
            setActiveTab("docs");
            setActiveSection("Changelog");
            setTimeout(() => document.getElementById("Changelog")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
          }}
          className="inline-flex items-center gap-1 text-[#F8CCAA]"
        >
          <Sparkles size={11} /> Changelog
        </button>
      </div>

      {/* TAB 1: MAIN WRITTEN DOCUMENTATION AND PLAYGROUND EXPLORER */}
      {activeTab === "docs" && (
        <div className="flex-1 w-full max-w-8xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 items-start gap-8 py-10">
          
          {/* 1.1 DOCUMENTATION SIDEBAR INDEX */}
          <aside className="lg:col-span-3 sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1 pb-6 flex flex-col text-left [scrollbar-width:thin] [scrollbar-color:rgba(248,204,170,0.35)_transparent]">
            <div className="rounded-3xl border border-white/[0.06] bg-white/[0.015] backdrop-blur-sm p-5 flex flex-col">
              <div className="flex flex-col gap-1.5 pb-4 border-b border-white/[0.06]">
                <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#F2C1A3] font-semibold">Documentation Index</span>
                <p className="text-xs font-light text-[#8e94a0] leading-relaxed">API schemas, SDK blocks, webhooks, security — and what changed, release by release.</p>
              </div>

              <div className="flex flex-col gap-6 mt-5">
                {docStructure.map((cat) => (
                  <div key={cat.category} className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-3 px-1.5">
                      <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/90 font-bold">{cat.category}</span>
                      <span className="h-px flex-1 bg-gradient-to-r from-white/15 to-transparent" />
                      <span className="font-mono text-[9px] text-[#8e94a0] border border-white/10 rounded-full px-1.5 py-0.5">{cat.items.length}</span>
                    </div>
                    <div className="flex flex-col gap-1 mt-1.5">
                      {cat.items.map((item) => {
                        const isActive = activeSection === item.id;
                        const isChangelog = item.id === "Changelog";
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveSection(item.id);
                              document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className={`relative group text-left text-[13px] leading-snug py-2.5 px-3.5 rounded-xl transition-all duration-300 cursor-pointer ${
                              isActive
                                ? "bg-gradient-to-r from-[#F2C1A3]/[0.16] to-[#F8CCAA]/[0.05] text-[#F8CCAA] font-medium shadow-[inset_0_0_0_1px_rgba(248,204,170,0.18)]"
                                : isChangelog
                                  ? "text-[#F2C1A3] hover:bg-[#F2C1A3]/[0.08] font-medium"
                                  : "text-[#9aa1b0] hover:text-white hover:bg-white/[0.04] hover:translate-x-0.5"
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="docsSidebarActive"
                                className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-full bg-gradient-to-b from-[#F2C1A3] to-[#F8CCAA] shadow-[0_0_8px_rgba(242,193,163,0.8)]"
                                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                              />
                            )}
                            <span className="flex items-center gap-2">
                              {isChangelog && <Sparkles size={13} className="shrink-0" />}
                              <span>{item.label}</span>
                              {isChangelog && (
                                <span className="ml-auto font-mono text-[8px] tracking-widest uppercase px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-bold">
                                  v1.5
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* 1.2 MAIN TECHNICAL WRITTEN SPECIFICATIONS */}
          <main className="lg:col-span-5 flex flex-col gap-20 text-left border-r border-white/[0.04] pr-8 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-none">
            
            {/* OVERVIEW SECTION */}
            <section id="Introduction" className="scroll-mt-28 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 px-2 py-0.5 rounded text-[#F2C1A3]">SPEC v1.2</span>
                <span className="text-[10px] text-[#8e94a0] font-mono">ACADEMIC PARITY TELEMETRY</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-serif text-white font-light tracking-tight">
                Developer <span className="text-[#F2C1A3] italic">Ecosystem</span>
              </h1>
              <p className="text-sm font-light leading-relaxed text-[#8e94a0]">
                Integrate, evaluate, and sync team deliverables securely. ContriTrack offers granular JSON API gateway structures, cryptographic webhook triggers, relational database access models, and certified evaluation export scripts.
              </p>
              
              <div className="p-5 rounded-2xl bg-white/[0.01] border border-white/[0.06] text-xs leading-relaxed text-[#8e94a0] flex items-start gap-3">
                <Sparkles size={16} className="text-[#F8CCAA] shrink-0 mt-0.5" />
                <span>
                  <strong>Stripe-Style Sandbox Integration:</strong> Use your actual generated credential keys in the right pane to probe active workspace tables. Real database inputs generate real telemetry outputs.
                </span>
              </div>
            </section>

            {/* BEARER AUTHENTICATION */}
            <section id="Authentication" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">Bearer Authentication</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                All REST payloads directed at our API gateway require secure authorization signatures. Declare your live bearer credential token key inside the standard HTTP headers:
              </p>
              <div className="p-4 rounded-xl bg-black/50 border border-white/5 text-[10.5px] font-mono text-white flex justify-between items-center">
                <span>Authorization: Bearer YOUR_API_TOKEN_HERE</span>
                <button 
                  onClick={() => handleCopy("auth-header", "Authorization: Bearer YOUR_API_TOKEN_HERE")}
                  className="p-1 hover:bg-white/5 rounded text-[#8e94a0] hover:text-white transition"
                  title="Copy Header Signature"
                >
                  {copiedId === "auth-header" ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                </button>
              </div>
              <p className="text-[10px] text-[#8e94a0] leading-relaxed">
                <span className="text-[#F8CCAA] font-bold">Note:</span> Plaintext tokens are cryptographically hashed using sha256 before storage in PostgreSQL. Ensure credentials remain private.
              </p>
            </section>

            {/* GATEWAY RATE LIMITS */}
            <section id="Rate Limits" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">Gateway Rate Limits</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                To maintain high availability across university student workspaces, rate limiting checks evaluate all live token queues. Limits allow up to <strong>60 requests per minute</strong> per key. Throttled threads receive standard HTTP 429 payloads containing details on when queries resume:
              </p>
            </section>

            {/* WORKSPACES API */}
            <section id="Workspaces API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">4. Workspaces API</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Fetch multi-tenant isolation scopes, members role metrics, and active invites.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono">
                <span className="text-emerald-400">GET</span> /api/developer/workspaces
              </div>
            </section>

            {/* TASKS API */}
            <section id="Tasks API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">5. Tasks Deliverables</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Query active Kanban deliverables, estimated sprint velocities, or assign tasks to teammates.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono flex flex-col gap-1.5">
                <div><span className="text-emerald-400">GET</span> /api/developer/tasks</div>
                <div><span className="text-[#F8CCAA]">POST</span> /api/developer/tasks</div>
              </div>
            </section>

            {/* ANALYTICS API */}
            <section id="Analytics API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">6. Contribution Telemetry</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Extract raw contributor shares, aggregated lines of code changed, commit velocities, and team collaborative score matrix profiles.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono">
                <span className="text-emerald-400">GET</span> /api/developer/analytics
              </div>
            </section>

            {/* MEETINGS API */}
            <section id="Meetings API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">7. Meetings Tracker</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Log retro actions, schedule sprints, or audit peer attendance records.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono flex flex-col gap-1.5">
                <div><span className="text-emerald-400">GET</span> /api/developer/meetings</div>
                <div><span className="text-[#F8CCAA]">POST</span> /api/developer/meetings</div>
              </div>
            </section>

            {/* AI INSIGHTS & BURNOUT API */}
            <section id="AI Insights API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">8. AI Intelligence & Burnout Telemetry</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Retrieve real-time Gemini AI workload analysis, burnout signals, team stress levels, and collaboration parity metrics for your authorized workspace.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono">
                <span className="text-emerald-400">GET</span> /api/developer/ai/insights
              </div>
            </section>

            {/* AI SPRINT SUMMARY API */}
            <section id="Sprint Summary API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">9. AI Sprint Summaries</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Generate an on-demand AI sprint wrap-up report summarizing completed deliverables, work-in-progress concurrency, overdue bottlenecks, and top contributors.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono">
                <span className="text-[#F8CCAA]">POST</span> /api/developer/ai/sprint-summary
              </div>
            </section>

            {/* REPORTS EXPORT (CSV / PDF) API */}
            <section id="Reports Export API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">10. Grading & Reports Export (CSV / PDF)</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Export raw student telemetry for LMS grading systems (Canvas, Blackboard, Excel) or generate certified contribution PDF certificates.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono flex flex-col gap-1.5">
                <div><span className="text-emerald-400">GET</span> /api/developer/reports/export-csv <span className="text-white/40 text-[9px]">(Downloads formatted CSV)</span></div>
                <div><span className="text-[#F8CCAA]">POST</span> /api/developer/reports/generate-pdf <span className="text-white/40 text-[9px]">(Creates signed PDF)</span></div>
              </div>
            </section>

            {/* ACADEMIC HUBS OBSERVATORY API */}
            <section id="Academic Hubs API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">11. Academic Hubs Observatory</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Query institutional hubs across Capstones, Open Source labs, AI Research clusters, Hackathons, and Faculty Oversight.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono flex flex-col gap-1.5">
                <div><span className="text-emerald-400">GET</span> /api/developer/hubs <span className="text-white/40 text-[9px]">(Lists all certified hubs)</span></div>
                <div><span className="text-emerald-400">GET</span> /api/developer/hubs/:slug <span className="text-white/40 text-[9px]">(Hub details & linked projects)</span></div>
              </div>
            </section>

            {/* MEMBERS & PRESENCE API */}
            <section id="Members & Presence API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">12. Teammate Live Presence</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Retrieve real-time presence heartbeats, teammate roles, and active task focus across workspace members.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono">
                <span className="text-emerald-400">GET</span> /api/developer/members/presence
              </div>
            </section>

            {/* DAILY STANDUPS API */}
            <section id="Standups API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">13. Daily Standups (Discord / Slack Integration)</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Query recent team standup logs or submit automated standup updates directly from Slack or Discord bot webhooks.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono flex flex-col gap-1.5">
                <div><span className="text-emerald-400">GET</span> /api/developer/standups</div>
                <div><span className="text-[#F8CCAA]">POST</span> /api/developer/standups</div>
              </div>
            </section>

            {/* CI/CD BUILD INGESTION API */}
            <section id="CI/CD Build Ingestion API" className="scroll-mt-28 flex flex-col gap-4">
              <h3 className="text-lg font-serif text-white font-light">14. CI/CD Build Ingestion</h3>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Ingest automated build results, test pass/fail counts, and code coverage percentages from GitLab CI, CircleCI, Jenkins, or GitHub Actions.
              </p>
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl text-[10px] font-mono">
                <span className="text-[#F8CCAA]">POST</span> /api/developer/ci/build-event
              </div>
            </section>

            {/* WEBHOOK INGESTION */}
            <section id="Webhooks" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">Webhook Ingestion</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Set up automated real-time loops. The ContriTrack gateway triggers POST requests directed at your university sync servers on teammate changes:
              </p>
              <div className="p-4 rounded-xl border border-white/5 bg-black/60 text-[9.5px] font-mono text-white/90 leading-relaxed overflow-x-auto">
                <span className="text-[#8e94a0]">{"// Cryptographic signature payload verification"}</span><br />
                const computed = crypto.createHmac(&apos;sha256&apos;, secret).update(body).digest(&apos;hex&apos;);<br />
                if (signature !== computed) throw new Error(&apos;Invalid payload signature&apos;);
              </div>
            </section>

            {/* NODE / TS SDK */}
            <section id="SDK" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">Node / TS SDK</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Deeply integrate TeamTrace metrics using our official npm package within Node, JavaScript, or TypeScript environments:
              </p>
              <div className="p-4 rounded-xl border border-white/5 bg-black/60 text-[10px] font-mono text-[#F2C1A3]">
                import {"{ TeamTrace }"} from &apos;@contritrack/sdk&apos;;<br />
                const client = new TeamTrace({"{"} apiKey: &apos;ct_live_...&apos; {"}"});<br />
                const tasks = await client.tasks.list();
              </div>
            </section>

            {/* CLI COMMAND LINE INTERFACE */}
            <section id="CLI" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">Command Line Interface</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Quickly audit, initialize, and orchestrate telemetry bridges directly from your global terminal toolkit.
              </p>
              <div className="p-4 rounded-xl bg-black/70 border border-white/5 text-[10px] font-mono text-emerald-400">
                npm i -g @contritrack/cli<br />
                contritrack init --workspace ws_7281c<br />
                contritrack telemetry sync
              </div>
            </section>

            {/* DATABASE SCHEMA */}
            <section id="Database Schema" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">Prisma Database Model</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Our operational PostgreSQL relational mappings structure:
              </p>
              <div className="p-4 rounded-xl border border-white/5 bg-black/60 text-[9px] font-mono text-white/80 leading-relaxed max-h-[300px] overflow-y-auto">
                <span className="text-[#857C91]">model ApiKey {"{"}</span><br />
                &nbsp;&nbsp;id &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;String &nbsp;&nbsp;@id @default(uuid())<br />
                &nbsp;&nbsp;userId &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;String<br />
                &nbsp;&nbsp;workspaceId String<br />
                &nbsp;&nbsp;hashedKey &nbsp;&nbsp;String &nbsp;&nbsp;@unique<br />
                &nbsp;&nbsp;permissions String[]<br />
                &nbsp;&nbsp;revoked &nbsp;&nbsp;&nbsp;&nbsp;Boolean @default(false)<br />
                <span className="text-[#857C91]">{"}"}</span>
              </div>
            </section>

            {/* SECURITY & TRUST - POSTGRES RLS & JWT */}
            <section id="RLS" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">12. Postgres RLS & JWT</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                To maintain cryptographic tenant isolation across university student workspaces, ContriTrack deploys PostgreSQL <strong>Row Level Security (RLS)</strong> policies. RLS is enabled on every public table in the database.
              </p>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                In addition, the application server enforces workspace-scoped authorization on every request (<code className="text-[#F8CCAA]">requireWorkspaceMember</code>), verifying the caller&apos;s membership and role before any query runs. RLS policies act as a second isolation layer for direct database connections:
              </p>
              <div className="p-4 rounded-xl border border-white/5 bg-black/60 text-[9px] font-mono text-white/80 leading-relaxed overflow-x-auto">
                <span className="text-[#857C91]">{"-- Configure active isolation scopes"}</span><br />
                ALTER TABLE &quot;ContributionSummary&quot; ENABLE ROW LEVEL SECURITY;<br /><br />
                CREATE POLICY workspace_isolation ON &quot;ContributionSummary&quot;<br />
                &nbsp;&nbsp;FOR ALL<br />
                &nbsp;&nbsp;USING (workspaceId = current_setting(&apos;request.jwt.claim.workspaceId&apos;, true));
              </div>
            </section>

            {/* SECURITY & TRUST - API AUTHORIZATION SCOPES */}
            <section id="Security Scopes" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">13. API Authorization Scopes</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Access permissions are restricted using granular scopes that map exactly to student and professor workspace operations:
              </p>
              <div className="border border-white/5 rounded-2xl overflow-hidden bg-black/20 text-xs">
                <table className="w-full text-left">
                  <thead className="bg-white/[0.02] text-[#8e94a0] font-mono border-b border-white/5">
                    <tr>
                      <th className="p-3 font-semibold text-[9px] uppercase">Scope</th>
                      <th className="p-3 font-semibold text-[9px] uppercase">Permissions</th>
                      <th className="p-3 font-semibold text-[9px] uppercase">Constraints</th>
                    </tr>
                  </thead>
                  <tbody className="text-white/80 leading-relaxed font-sans text-[10.5px]">
                    <tr className="border-b border-white/5 hover:bg-white/[0.01]">
                      <td className="p-3 font-mono text-[#F8CCAA]">read</td>
                      <td className="p-3">Query active deliverables, fetch contribution metrics, list retro sync meetings.</td>
                      <td className="p-3 text-[#8e94a0]">Read-only. Cannot write deliverables.</td>
                    </tr>
                    <tr className="hover:bg-white/[0.01]">
                      <td className="p-3 font-mono text-[#F8CCAA]">write</td>
                      <td className="p-3">Schedule new meetings, log team retrospects, add Kanban items.</td>
                      <td className="p-3 text-[#8e94a0]">Cannot revoke lead owner tokens.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="Changelog" className="scroll-mt-28 flex flex-col gap-4">
              <h2 className="text-xl md:text-2xl font-serif text-white font-light">21. Changelog</h2>
              <p className="text-xs font-light leading-relaxed text-[#8e94a0]">
                Every notable change to ContriTrack, from the first production release to the current version.
                Format follows <span className="text-[#F8CCAA]">Keep a Changelog</span>; versions follow Semantic Versioning.
              </p>
              <div className="flex flex-col gap-5 mt-2">
                {changelogVersions.map((release) => (
                  <motion.div
                    key={release.version}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className={`relative rounded-2xl border p-5 md:p-6 transition-all duration-300 hover:-translate-y-0.5 ${
                      release.current
                        ? "border-[#F2C1A3]/35 bg-gradient-to-br from-[#F2C1A3]/[0.07] to-white/[0.015] shadow-[0_0_36px_rgba(242,193,163,0.07)] hover:border-[#F2C1A3]/55"
                        : "border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.035]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <h3 className="font-serif text-2xl text-white font-light">v{release.version}</h3>
                      {release.current && (
                        <span className="px-2.5 py-1 rounded-full text-[9px] font-mono uppercase tracking-widest font-bold bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] shadow-[0_0_14px_rgba(242,193,163,0.4)]">
                          Current
                        </span>
                      )}
                      <span className="font-mono text-[10px] tracking-widest uppercase text-[#8e94a0] ml-auto">{release.date}</span>
                    </div>
                    {release.added.length > 0 && (
                      <div className="mt-3">
                        <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-emerald-300/90 mb-1.5">Added</p>
                        <ul className="list-disc pl-5 text-xs font-light leading-relaxed text-white/80 marker:text-[#525871]">
                          {release.added.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                      </div>
                    )}
                    {release.changed.length > 0 && (
                      <div className="mt-3">
                        <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#F8CCAA] mb-1.5">Changed</p>
                        <ul className="list-disc pl-5 text-xs font-light leading-relaxed text-white/80 marker:text-[#525871]">
                          {release.changed.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                      </div>
                    )}
                    {release.fixed.length > 0 && (
                      <div className="mt-3">
                        <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#CD9FA0] mb-1.5">Fixed</p>
                        <ul className="list-disc pl-5 text-xs font-light leading-relaxed text-white/80 marker:text-[#525871]">
                          {release.fixed.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </section>

          </main>

          {/* 1.3 RIGHT SIDEBAR - THE STRIPE LIVE API EXPLORER */}
          <aside className="lg:col-span-4 sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-none flex flex-col gap-6 text-left">
            <div className="p-5 rounded-3xl border border-white/10 bg-[#0e1017]/95 shadow-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <div className="flex items-center gap-2">
                  <Terminal size={14} className="text-[#F8CCAA]" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#F8CCAA] font-bold">Live API Playground</span>
                </div>
                {responseStatus && (
                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                    responseStatus === 200 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-red-500/10 text-red-400 border border-red-500/20"
                  }`}>
                    {responseStatus} {responseStatus === 200 ? "OK" : "ERROR"}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                
                {/* 1. Live key injector */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="play-key" className="text-[9px] font-mono uppercase text-[#8e94a0]">API Secret Key Credentials</label>
                  <div className="relative">
                    <input
                      id="play-key"
                      type="password"
                      value={playgroundKey}
                      onChange={(e) => setPlaygroundKey(e.target.value)}
                      placeholder="ct_live_..."
                      className="w-full pl-3 pr-8 py-2 rounded-xl bg-black/40 border border-white/5 font-mono text-[10px] text-white focus:outline-none focus:border-[#F8CCAA]/30"
                    />
                    <Key size={10} className="absolute right-3 top-3 text-[#8e94a0]" />
                  </div>
                </div>

                {/* 2. Custom Themed Endpoint Selector Opening Downwards */}
                <div ref={endpointDropdownRef} className="relative flex flex-col gap-1.5 z-30">
                  <label className="text-[9px] font-mono uppercase text-[#8e94a0]">Select Action Target</label>
                  
                  {/* Custom Trigger Button */}
                  <button
                    type="button"
                    onClick={() => setIsEndpointDropdownOpen(prev => !prev)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/60 hover:bg-black/80 border border-white/10 hover:border-[#F8CCAA]/40 text-left font-mono text-[10px] text-white flex items-center justify-between transition cursor-pointer shadow-inner group"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-mono font-bold tracking-wider ${
                        selectedEndpointDetails.method === 'GET' 
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' 
                          : 'bg-[#F8CCAA]/15 text-[#F8CCAA] border border-[#F8CCAA]/25'
                      }`}>
                        {selectedEndpointDetails.method}
                      </span>
                      <span className="text-white font-medium text-xs font-mono">{selectedEndpointDetails.path}</span>
                      <span className="text-[9.5px] text-[#8e94a0] font-sans truncate hidden sm:inline">
                        — {selectedEndpointDetails.label}
                      </span>
                    </div>
                    <ChevronDown 
                      size={13} 
                      className={`text-[#F8CCAA] shrink-0 transition-transform duration-200 ${isEndpointDropdownOpen ? 'rotate-180' : ''}`} 
                    />
                  </button>

                  {/* Dropdown Popup Opening UNDER / DOWNWARDS */}
                  <AnimatePresence>
                    {isEndpointDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute top-full left-0 right-0 mt-2 z-50 rounded-2xl bg-[#0e1017] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.9)] backdrop-blur-2xl p-2 max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-white/15 scrollbar-track-transparent hover:scrollbar-thumb-[#F8CCAA]/30 flex flex-col gap-2.5"
                      >
                        {ENDPOINT_GROUPS.map((group) => (
                          <div key={group.group} className="flex flex-col gap-1">
                            <div className="text-[8.5px] font-mono uppercase tracking-widest text-[#F2C1A3] font-bold px-2.5 py-1 flex items-center gap-1.5 border-b border-white/5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#F2C1A3]" />
                              <span>{group.group}</span>
                            </div>
                            
                            <div className="flex flex-col gap-0.5 pt-0.5">
                              {group.options.map((opt) => {
                                const isSelected = playgroundEndpoint === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      handleEndpointSelect(opt.value);
                                      setIsEndpointDropdownOpen(false);
                                    }}
                                    className={`w-full px-2.5 py-2 rounded-xl text-left transition flex items-center justify-between group cursor-pointer ${
                                      isSelected 
                                        ? 'bg-[#F8CCAA]/15 border border-[#F8CCAA]/35 text-white' 
                                        : 'hover:bg-white/[0.06] text-[#8e94a0] hover:text-white border border-transparent'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 truncate">
                                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold shrink-0 ${
                                        opt.method === 'GET' 
                                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' 
                                          : 'bg-[#F8CCAA]/15 text-[#F8CCAA] border border-[#F8CCAA]/25'
                                      }`}>
                                        {opt.method}
                                      </span>
                                      <div className="flex flex-col truncate">
                                        <span className="text-[10px] font-mono text-white/95 font-medium group-hover:text-white truncate">
                                          {opt.path}
                                        </span>
                                        <span className="text-[9px] text-[#8e94a0] group-hover:text-[#F8CCAA]/80 truncate font-sans">
                                          {opt.label}
                                        </span>
                                      </div>
                                    </div>
                                    {isSelected && (
                                      <Check size={12} className="text-[#F8CCAA] shrink-0 ml-2" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 3. Conditional POST payload payload view */}
                {playgroundEndpoint.startsWith("POST") && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="play-payload" className="text-[9px] font-mono uppercase text-[#8e94a0]">JSON request payload</label>
                    <textarea
                      id="play-payload"
                      rows={4}
                      value={playgroundPayload}
                      onChange={(e) => setPlaygroundPayload(e.target.value)}
                      className="w-full p-3 rounded-xl bg-black/40 border border-white/5 font-mono text-[9px] text-[#F8CCAA] focus:outline-none focus:border-[#F8CCAA]/30"
                    />
                  </div>
                )}

                <button
                  onClick={handlePlaygroundSend}
                  disabled={isPlayinggroundLoading || !playgroundKey}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-bold text-[10.5px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  {isPlayinggroundLoading ? (
                    <>
                      <RefreshCw size={12} className="animate-spin text-[#12131e]" />
                      <span>gateway querying...</span>
                    </>
                  ) : (
                    <>
                      <Send size={11} className="text-[#12131e]" />
                      <span>Execute Sandbox Request</span>
                    </>
                  )}
                </button>
              </div>

              {/* RESPONSE METADATA & DATA VIEWER */}
              <div className="flex flex-col gap-2 border-t border-white/5 pt-4">
                <div className="text-[8px] font-mono text-[#8e94a0] uppercase tracking-wider">Gateway Response Output</div>
                <div className="p-3.5 rounded-2xl bg-black/50 border border-white/5 font-mono text-[9px] text-[#F8CCAA] overflow-x-auto max-h-[220px] scrollbar-thin whitespace-pre leading-relaxed">
                  {playgroundResponse}
                </div>
              </div>
            </div>
          </aside>

        </div>
      )}

      {/* TAB 2: DEVELOPER CONSOLE - REAL API KEY MANAGEMENT SYSTEM */}
      {activeTab === "console" && (
        <div className="flex-1 w-full max-w-6xl mx-auto px-6 py-10 flex flex-col gap-8 text-left">
          
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3] font-semibold">Dev Credentials Gateway</span>
            <h1 className="text-2xl md:text-4xl font-serif text-white font-light">Developer Console</h1>
            <p className="text-xs text-[#8e94a0]">
              Create, revoke, and manage secure relational API keys. Keys belong cleanly to workspace clusters.
            </p>
          </div>

          {!user ? (
            <div className="p-8 rounded-3xl border border-white/5 bg-white/[0.01] text-center flex flex-col items-center gap-4">
              <ShieldAlert className="text-[#F8CCAA]" size={36} />
              <h3 className="text-white font-serif font-light">Developer Authorization Required</h3>
              <p className="text-xs text-[#8e94a0] max-w-md">
                Please log in to your ContriTrack student/organization account inside the dashboard to generate and manage secure access keys.
              </p>
              <Link href="/auth" className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] text-xs font-mono font-bold tracking-wider">
                Authenticate Session
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* 2.1 CREATE NEW CREDENTIALS INTERFACE */}
              <div className="lg:col-span-4 p-6 rounded-3xl border border-white/10 bg-[#0e1017] shadow-xl flex flex-col gap-5">
                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                  <Sliders size={14} className="text-[#F8CCAA]" />
                  <h3 className="text-sm font-mono uppercase tracking-wider text-white font-bold">Create Credentials Token</h3>
                </div>

                {/* Workspace Select */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="workspace-select" className="text-[9px] font-mono uppercase text-[#8e94a0]">Bind to Workspace</label>
                  <select
                    id="workspace-select"
                    value={selectedWorkspaceId}
                    onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-black/40 border border-white/5 font-mono text-[10px] text-white focus:outline-none cursor-pointer"
                  >
                    {userWorkspaces.length === 0 ? (
                      <option value="">No Active Workspaces Found</option>
                    ) : (
                      userWorkspaces.map(w => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))
                    )}
                  </select>
                </div>

                {/* Key Name Input */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="key-name" className="text-[9px] font-mono uppercase text-[#8e94a0]">Key Reference Name</label>
                  <input
                    id="key-name"
                    type="text"
                    placeholder="e.g. CLI Production, Webhook sync"
                    value={apiKeyName}
                    onChange={(e) => setApiKeyName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-black/40 border border-white/5 font-mono text-[10px] text-white focus:outline-none focus:border-[#F8CCAA]/30"
                  />
                </div>

                {/* Scopes Toggles */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[9px] font-mono uppercase text-[#8e94a0] block mb-1">Authorization Scopes</span>
                  <div className="flex gap-4 text-xs font-mono text-white">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedPermissions.includes("read")} 
                        onChange={(e) => {
                          if (e.target.checked) setSelectedPermissions(prev => [...prev, "read"]);
                          else setSelectedPermissions(prev => prev.filter(p => p !== "read"));
                        }}
                        className="rounded border-white/10 accent-[#F8CCAA]" 
                      />
                      <span>read</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedPermissions.includes("write")} 
                        onChange={(e) => {
                          if (e.target.checked) setSelectedPermissions(prev => [...prev, "write"]);
                          else setSelectedPermissions(prev => prev.filter(p => p !== "write"));
                        }}
                        className="rounded border-white/10 accent-[#F8CCAA]" 
                      />
                      <span>write</span>
                    </label>
                  </div>
                </div>

                {/* Token Expiration select */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="expiration-select" className="text-[9px] font-mono uppercase text-[#8e94a0]">Token Expiry Term</label>
                  <select
                    id="expiration-select"
                    value={expirationDays}
                    onChange={(e) => setExpirationDays(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-black/40 border border-white/5 font-mono text-[10px] text-white focus:outline-none cursor-pointer"
                  >
                    <option value={7}>7 Days (Transient Test)</option>
                    <option value={30}>30 Days (Standard Sprint)</option>
                    <option value={90}>90 Days (Full Semester)</option>
                    <option value={365}>365 Days (Long-term Bridge)</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateKey}
                  disabled={isCreatingKey || !apiKeyName}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-bold text-[10.5px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  {isCreatingKey ? (
                    <>
                      <RefreshCw size={12} className="animate-spin text-[#12131e]" />
                      <span>hashing credentials...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={12} className="text-[#12131e]" />
                      <span>Generate Live API Key</span>
                    </>
                  )}
                </button>
              </div>

              {/* 2.2 CREDENTIALS POP-UP & ACTIVE KEYS MATRIX */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                
                {/* ONE-TIME VISIBLE RAW SECRET POP-UP */}
                <AnimatePresence>
                  {newlyCreatedKey && (
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="p-5 rounded-3xl border border-[#F8CCAA]/40 bg-[#121010] shadow-2xl flex flex-col gap-3.5 text-left relative"
                    >
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="text-amber-400" size={16} />
                        <h4 className="text-white text-xs font-mono font-bold uppercase tracking-wider">Secret Key Generated - One Time Display!</h4>
                      </div>
                      <p className="text-[11px] text-[#8e94a0] leading-relaxed">
                        Copy this secret key credentials now. For security purposes, you will <strong className="text-white">not be able to see this key again</strong> once you navigate away or close this box.
                      </p>
                      
                      <div className="p-3.5 rounded-2xl bg-black/60 border border-white/5 font-mono text-xs text-white flex justify-between items-center gap-4">
                        <span className="text-[#F8CCAA] tracking-wider select-all">{newlyCreatedKey}</span>
                        <button
                          onClick={() => handleCopy("new-key", newlyCreatedKey)}
                          className="p-1.5 hover:bg-white/5 rounded text-[#8e94a0] hover:text-white transition"
                          title="Copy generated API key"
                        >
                          {copiedId === "new-key" ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* ACTIVE KEYS TABLE CONTAINER */}
                <div className="p-6 rounded-3xl border border-white/5 bg-white/[0.01] flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#F8CCAA] uppercase tracking-widest font-semibold">Active Key Mappings</span>
                    {isFetchingKeys && <RefreshCw size={12} className="animate-spin text-[#F8CCAA]" />}
                  </div>

                  {apiKeys.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#8e94a0]">
                      No active credential tokens found for this workspace. Use the panel on the left to initialize a token key.
                    </div>
                  ) : (
                    <div className="border border-white/5 rounded-2xl overflow-hidden bg-black/20">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-white/[0.02] text-[#8e94a0] font-mono border-b border-white/5">
                          <tr>
                            <th className="p-4">Key Descriptor</th>
                            <th className="p-4">Preview</th>
                            <th className="p-4">Scopes</th>
                            <th className="p-4">Last Sync Used</th>
                            <th className="p-4">Revoke</th>
                          </tr>
                        </thead>
                        <tbody className="text-white/80">
                          {apiKeys.map(k => (
                            <tr key={k.id} className="border-b border-white/5 hover:bg-white/[0.01]">
                              <td className="p-4 font-medium text-white">{k.name}</td>
                              <td className="p-4 font-mono text-[10.5px] text-[#F8CCAA]">{k.previewKey}</td>
                              <td className="p-4">
                                <div className="flex gap-1.5">
                                  {k.permissions.map(p => (
                                    <span key={p} className="text-[8px] font-mono bg-white/5 border border-white/10 px-1.5 py-0.5 rounded uppercase text-white/80">
                                      {p}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="p-4 font-mono text-[10px] text-[#8e94a0]">
                                {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : "Never"}
                              </td>
                              <td className="p-4">
                                <button
                                  onClick={() => handleRevokeKey(k.id)}
                                  className="p-1.5 hover:bg-red-500/10 text-[#8e94a0] hover:text-red-400 rounded transition cursor-pointer"
                                  title="Revoke Credentials Key"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* TAB 3: SYSTEM DIAGNOSTICS - LIVE INTERACTIVE RUNNER */}
      {activeTab === "diagnostics" && (
        <div className="flex-1 w-full max-w-4xl mx-auto px-6 py-10 flex flex-col gap-8 text-left">
          
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3] font-semibold">Security Auditing & telemetry Checks</span>
            <h1 className="text-2xl md:text-4xl font-serif text-white font-light">Interactive Diagnostics</h1>
            <p className="text-xs text-[#8e94a0]">
              Query active database, firebase state, and gateway webhooks triggers inside your workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            
            {/* Control panel */}
            <div className="md:col-span-4 p-6 rounded-3xl border border-white/10 bg-[#0e1017] flex flex-col gap-4 text-center">
              <Activity className="mx-auto text-[#F8CCAA]" size={32} />
              <h3 className="text-white font-serif font-light text-sm">System Health Analyzer</h3>
              <p className="text-[10.5px] text-[#8e94a0] leading-relaxed">
                Analyze response thresholds, database connectivity, and active sync webhook statuses.
              </p>

              <button
                onClick={runDiagnostics}
                disabled={isDiagnosticRunning}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-bold text-[10.5px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition hover:opacity-90 disabled:opacity-40 cursor-pointer"
              >
                {isDiagnosticRunning ? (
                  <>
                    <RefreshCw size={12} className="animate-spin text-[#12131e]" />
                    <span>Analyzing... {diagnosticProgress}%</span>
                  </>
                ) : (
                  <>
                    <Play size={12} className="text-[#12131e]" />
                    <span>Run System Diagnostics</span>
                  </>
                )}
              </button>
            </div>

            {/* Diagnostic Logs */}
            <div className="md:col-span-8 p-6 rounded-3xl border border-white/5 bg-white/[0.01] flex flex-col gap-4">
              <span className="text-xs font-mono text-[#F2C1A3] uppercase tracking-widest font-semibold">Diagnostic Logs</span>
              
              <div className="flex flex-col gap-3">
                {diagnosticLogs.map((log, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-black/40 border border-white/5 flex items-start gap-4 justify-between">
                    <div className="flex flex-col gap-1">
                      <span className="text-white text-xs font-semibold">{log.name}</span>
                      <span className="text-[10px] text-[#8e94a0]">{log.detail}</span>
                    </div>
                    <div>
                      {isDiagnosticRunning && diagnosticProgress < (idx + 1) * 20 ? (
                        <RefreshCw size={14} className="animate-spin text-[#F8CCAA]" />
                      ) : (
                        <CheckCircle2 size={14} className="text-emerald-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* DYNAMIC INSTANT SEARCH OVERLAY MODAL */}
      <AnimatePresence>
        {isSearchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-[#0e1017] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-left"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/5">
                <Search size={14} className="text-[#8e94a0]" />
                <input
                  type="text"
                  placeholder="Search developer specifications..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-white text-xs focus:outline-none focus:ring-0 placeholder-[#8e94a0]"
                  autoFocus
                />
                <button onClick={() => setIsSearchOpen(false)} className="text-[#8e94a0] hover:text-white" title="Close Search">
                  <X size={14} />
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto p-2 flex flex-col gap-1">
                {filteredDocItems.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#8e94a0]">No specs matched your query.</div>
                ) : (
                  filteredDocItems.map(cat => (
                    <div key={cat.category} className="flex flex-col gap-0.5">
                      <span className="text-[8px] font-mono uppercase tracking-widest text-[#F2C1A3] px-2 py-1 block">{cat.category}</span>
                      {cat.items.map(item => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveSection(item.id);
                            setActiveTab("docs");
                            setIsSearchOpen(false);
                            setTimeout(() => {
                              document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }, 100);
                          }}
                          className="w-full text-left text-xs p-2 rounded-lg hover:bg-white/5 text-white/90 transition flex items-center justify-between"
                        >
                          <span>{item.label}</span>
                          <ChevronRight size={10} className="text-[#8e94a0]" />
                        </button>
                      ))}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="w-full border-t border-white/[0.04] bg-[#07080b] py-8 px-6 text-center text-xs text-[#8e94a0] font-light mt-auto">
        <span>© {new Date().getFullYear()} ContriTrack Developer ecosystem. Backed by Relational Database Mappings.</span>
      </footer>

    </div>
  );
}
