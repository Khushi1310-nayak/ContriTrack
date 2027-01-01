"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Shield,
  Users,
  Eye,
  TrendingUp,
  Clock,
  Layers,
  FileText,
  Github,
  Zap,
  Award,
  Activity,
  Calendar,
  Key,
  Database,
  Cloud,
  Cpu,
  Lock,
  GraduationCap,
  BrainCircuit,
  CheckCircle2,
  Building2,
  Bell,
  Trophy,
  Download,
  Presentation,
  Printer,
} from "lucide-react";

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
};

/* ---------------------------------------------------------------- */
/*  README-sourced content: real capabilities, no invented numbers  */
/* ---------------------------------------------------------------- */

const coreFeatures = [
  {
    icon: Building2,
    title: "Multi-Tenant Workspaces",
    desc: "Dynamic workspace creation, teammate role assignments (Owner, Admin, Contributor, Viewer), and 5-minute rolling invite codes.",
  },
  {
    icon: TrendingUp,
    title: "Telemetry & Jain's Fairness Index",
    desc: "Contribution analytics calculating commit shares, lines changed, deliverable velocity, and mathematical workload fairness.",
  },
  {
    icon: BrainCircuit,
    title: "AI Collaboration Intelligence",
    desc: "OpenRouter-powered sprint analysis and burnout signals (5/30/100 generations per semester by plan, with rule-based insights always available), plus on-demand sprint summaries.",
  },
  {
    icon: GraduationCap,
    title: "Academic Hubs Observatory",
    desc: "Approved Institution workspaces can link to five hub categories — Senior Capstone, Open-Source Innovation, AI Research Labs, Hackathon Sprints, and Faculty Oversight — for scoped faculty review.",
  },
  {
    icon: Key,
    title: "Developer REST API & Sandbox",
    desc: "REST API on Team and Institution plans: ct_live_ Bearer tokens (SHA-256 hashed), scoped permissions, rate limiting, webhooks, and an in-browser live testing playground.",
  },
  {
    icon: Layers,
    title: "Kanban Sprint Board",
    desc: "Full deliverable lifecycle tracking across backlog, todo, in-progress and completed states, with assignee management, activity timelines, and @mentions.",
  },
  {
    icon: Bell,
    title: "Notifications, Web Push & SMTP",
    desc: "In-app inbox with silent polling, unread badges, threaded replies, Service Worker push notifications, and automated Nodemailer email alerts.",
  },
  {
    icon: Calendar,
    title: "Meetings Tracker",
    desc: "Video meeting scheduling, attendance auditing, and action-item coordination across your team.",
  },
  {
    icon: Trophy,
    title: "Recruitment & ATS",
    desc: "Public career portal, private resume storage, and admin-authenticated candidate management pipeline.",
  },
  {
    icon: Lock,
    title: "Settings Vault & GDPR Backups",
    desc: "AES-256-GCM encrypted workspace snapshot archives with one-click download, report certificate verification, and a 14-day account recovery window.",
  },
];

const fairnessPoints = [
  { label: "Commit shares", detail: "Who pushed how much code" },
  { label: "Lines changed", detail: "Additions and deletions per member" },
  { label: "Deliverable velocity", detail: "Tasks resolved over time" },
  { label: "Fairness score", detail: "Jain's Index: 1 = perfectly balanced" },
];

const architectureLayers = [
  {
    title: "Client",
    subtitle: "Next.js 16 App Router",
    items: ["React Server Components", "__session JWT cookie", "Bearer ct_live_ tokens (Team+)"],
    color: "border-[#F2C1A3]/30",
    dot: "bg-[#F2C1A3]",
  },
  {
    title: "Application",
    subtitle: "Next.js Full-Stack",
    items: ["Server Actions", "Developer REST API", "Background crons"],
    color: "border-[#F8CCAA]/30",
    dot: "bg-[#F8CCAA]",
  },
  {
    title: "Data Layer",
    subtitle: "Prisma + PostgreSQL",
    items: ["Prisma ORM", "Supabase Postgres", "App-level workspace isolation"],
    color: "border-[#CD9FA0]/30",
    dot: "bg-[#CD9FA0]",
  },
  {
    title: "Integrations",
    subtitle: "Cloud Ecosystem",
    items: ["OpenRouter AI", "GitHub (Octokit)", "Firebase Auth", "Sentry"],
    color: "border-[#857C91]/30",
    dot: "bg-[#857C91]",
  },
];

const hubs = [
  "Senior Capstone & Thesis Observatory",
  "Open-Source University Innovation Hub",
  "AI & Data Science Research Lab Hub",
  "Competitive Hackathon & Build Sprint Hub",
  "Departmental Faculty & Grading Oversight Hub",
];

const flowSteps = [
  {
    num: 1,
    title: "Create Workspace",
    desc: "Invite teammates, assign roles, and share a rolling invite code.",
    icon: Users,
    accent: "text-[#F2C1A3]",
  },
  {
    num: 2,
    title: "Connect GitHub",
    desc: "Authorize repositories via OAuth and pull real commit telemetry.",
    icon: Github,
    accent: "text-[#F8CCAA]",
  },
  {
    num: 3,
    title: "Plan & Assign Tasks",
    desc: "Move deliverables across Kanban columns with owners and deadlines.",
    icon: Layers,
    accent: "text-[#CD9FA0]",
  },
  {
    num: 4,
    title: "Measure Fairness",
    desc: "Jain's Fairness Index turns raw activity into a balanced workload score.",
    icon: Activity,
    accent: "text-[#F2C1A3]",
  },
  {
    num: 5,
    title: "Export Proof",
    desc: "Generate professor-ready PDF and CSV reports backed by evidence.",
    icon: FileText,
    accent: "text-[#F8CCAA]",
  },
];

const missionCards = [
  {
    icon: Eye,
    title: "Transparency",
    desc: "Every sync, task transition, and meeting is logged and open to team review.",
    color: "text-[#F2C1A3]",
    glow: "bg-[#F2C1A3]/10",
  },
  {
    icon: Shield,
    title: "Accountability",
    desc: "Roles and tasks are owned. GitHub sync keeps credits honest.",
    color: "text-[#F8CCAA]",
    glow: "bg-[#F8CCAA]/10",
  },
  {
    icon: Users,
    title: "Collaboration",
    desc: "Shared workspaces and Kanban columns break unequal work silos.",
    color: "text-[#CD9FA0]",
    glow: "bg-[#CD9FA0]/10",
  },
  {
    icon: Award,
    title: "Academic Integrity",
    desc: "Evidence-backed reports professors can actually trust.",
    color: "text-[#F2C1A3]",
    glow: "bg-[#F2C1A3]/10",
  },
];

const techStackRows: Array<[string, string, string]> = [
  ["Framework", "Next.js 16 (App Router)", "Server Components & Server Actions"],
  ["Language", "TypeScript (Strict Mode)", "Type-safe full-stack development"],
  ["Database & ORM", "PostgreSQL (Supabase) · Prisma", "Relational data with membership-checked access"],
  ["Authentication", "Firebase Auth & Admin SDK", "Secure sessions with JWT cookies"],
  ["AI Systems", "OpenRouter API", "Sprint analysis and burnout signals"],
  ["Email & Alerts", "Nodemailer (SMTP)", "Transactional notifications"],
  ["Developer API", "REST Route Handlers", "SHA-256 key hashing, rate limiting"],
  ["Monitoring", "Sentry · Playwright", "Error telemetry and E2E coverage"],
  ["Deployment", "Vercel", "Edge-optimized global distribution"],
];

const pressKitItems = [
  {
    icon: Presentation,
    eyebrow: "Product Deck · PDF",
    title: "ContriTrack Deck",
    desc: "The full product story — the problem, how fairness scoring works, every feature, pricing, and how to get started. For professors, dev clubs, and team leads.",
    file: "ContriTrack_Deck.pdf",
    href: "/marketing/ContriTrack_Deck.pdf",
    cta: "Download the deck",
    accent: "text-[#F2C1A3]",
    glow: "bg-[#F2C1A3]/10 border-[#F2C1A3]/25",
    borderHover: "hover:border-[#F2C1A3]/50",
    shadowHover: "hover:shadow-[0_0_44px_rgba(242,193,163,0.14)]",
  },
  {
    icon: Printer,
    eyebrow: "One-Page Flyer · PDF",
    title: "ContriTrack Flyer",
    desc: "Everything on one page — tagline, how it works, a sample fairness snapshot, and pricing. Print it for noticeboards or share it to your class group chat.",
    file: "ContriTrack_Flyer.pdf",
    href: "/marketing/ContriTrack_Flyer.pdf",
    cta: "Download the flyer",
    accent: "text-[#F8CCAA]",
    glow: "bg-[#F8CCAA]/10 border-[#F8CCAA]/25",
    borderHover: "hover:border-[#F8CCAA]/50",
    shadowHover: "hover:shadow-[0_0_44px_rgba(248,204,170,0.14)]",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#11121b] text-white relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />
      <div className="absolute top-[40%] left-[20%] w-[500px] h-[500px] rounded-full bg-[#525871]/8 blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 md:py-32">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-24"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 text-[10px] font-medium text-[#F2C1A3] uppercase tracking-wider">
            <Sparkles size={12} /> About ContriTrack
          </span>
          <h1 className="mt-6 text-5xl md:text-7xl font-light font-serif text-white tracking-tight leading-[1.05]">
            Built for <span className="text-[#F2C1A3] italic">Fair</span> Collaboration
          </h1>
          <p className="mt-6 max-w-3xl mx-auto text-[#857C91] text-base md:text-lg leading-relaxed">
            ContriTrack is a full-stack <span className="text-white">Academic Collaboration and Telemetry Platform</span> that
            combines multi-tenant workspace management, synced GitHub commit telemetry, task sprints, member presence,
            OpenRouter-powered AI insights, and mathematical fairness scoring with <span className="text-white">Jain&apos;s Fairness Index</span>.
          </p>

          {/* Animated press-kit quick downloads */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.55 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            {pressKitItems.map((item) => (
              <motion.a
                key={item.file}
                href={item.href}
                download={item.file}
                whileHover={{ y: -2, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className={`group relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-white/12 bg-white/[0.03] px-5 py-2.5 text-xs font-medium text-white backdrop-blur-sm transition-colors duration-300 ${item.borderHover}`}
              >
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <item.icon size={14} className={item.accent} />
                {item.title}
                <motion.span
                  animate={{ y: [0, 3, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  className="text-[#857C91] group-hover:text-white transition-colors"
                >
                  <Download size={13} />
                </motion.span>
              </motion.a>
            ))}
          </motion.div>
        </motion.div>

        {/* Overview quote */}
        <motion.section {...reveal} className="mb-24">
          <div className="relative rounded-3xl border border-white/10 bg-[#0e1017]/80 backdrop-blur-xl p-8 md:p-12 overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-[#F2C1A3] via-[#CD9FA0] to-transparent" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">The Problem</span>
            <p className="mt-4 text-xl md:text-2xl font-light leading-relaxed text-[#c5c2ce] max-w-5xl">
              Student project teams face uneven workload distribution, no visibility into individual contributions,
              and subjective grading. Traditional task managers track what is <em className="text-white">planned</em> —
              ContriTrack quantifies who actually <em className="text-[#F2C1A3]">built it</em>.
            </p>
          </div>
        </motion.section>

        {/* Core Features */}
        <section className="mb-24">
          <motion.div {...reveal} className="text-center mb-14">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Core Capabilities</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              What ContriTrack <span className="text-[#F2C1A3] italic">Does</span>
            </h2>
            <p className="mt-4 max-w-2xl mx-auto text-sm text-[#857C91] leading-relaxed">
              Every module below ships in the product today.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {coreFeatures.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: (i % 3) * 0.08, duration: 0.45 }}
                whileHover={{ y: -6 }}
                className="group p-6 rounded-2xl border border-white/10 bg-white/[0.02] hover:border-[#F2C1A3]/30 hover:bg-[#F2C1A3]/[0.03] transition-colors duration-300 flex flex-col gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 flex items-center justify-center text-[#F2C1A3] group-hover:scale-110 transition-transform duration-300">
                  <feature.icon size={18} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-white text-sm font-medium group-hover:text-[#F2C1A3] transition">{feature.title}</span>
                  <span className="text-[#857C91] text-xs font-light leading-relaxed">{feature.desc}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* How It Works - vertical flow with clean circles */}
        <section className="mb-24">
          <motion.div {...reveal} className="text-center mb-14">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F8CCAA]">The Workflow</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              How It <span className="text-[#F8CCAA] italic">Works</span>
            </h2>
          </motion.div>

          <div className="relative max-w-3xl mx-auto">
            {/* Vertical connector line centered on the circles (circle is 56px wide → center = 28px) */}
            <div
              aria-hidden
              className="absolute left-[27px] top-8 bottom-8 w-[2px] bg-gradient-to-b from-[#F2C1A3]/40 via-[#CD9FA0]/30 to-transparent"
            />

            {flowSteps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: i * 0.08, duration: 0.45 }}
                className="relative flex items-start gap-8 pb-14 last:pb-0"
              >
                {/* Number circle - solid background so the line never shows through */}
                <div className="relative z-10 w-14 h-14 shrink-0 rounded-full border border-[#F2C1A3]/40 bg-[#11121b] flex items-center justify-center shadow-[0_0_24px_rgba(242,193,163,0.12)]">
                  <span className="font-serif text-lg text-[#F2C1A3]">{step.num}</span>
                </div>

                {/* Content card */}
                <div className="flex-1 mt-1 p-5 rounded-2xl border border-white/10 bg-white/[0.02] hover:border-white/20 transition-colors duration-300">
                  <div className="flex items-center gap-3 mb-1.5">
                    <step.icon size={15} className={step.accent} />
                    <span className="text-white text-sm font-medium">{step.title}</span>
                  </div>
                  <p className="text-[#857C91] text-xs font-light leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Fairness Index explainer */}
        <motion.section {...reveal} className="mb-24">
          <div className="rounded-3xl border border-white/10 bg-[#0e1017]/80 backdrop-blur-xl p-8 md:p-12 grid gap-10 md:grid-cols-2 items-center">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#CD9FA0]">The Math</span>
              <h2 className="mt-3 text-3xl md:text-4xl font-light font-serif text-white tracking-tight">
                Jain&apos;s Fairness <span className="text-[#CD9FA0] italic">Index</span>
              </h2>
              <p className="mt-4 text-sm text-[#857C91] leading-relaxed">
                A standard network-theory metric adapted for teamwork: it returns a score between 0 and 1,
                where <span className="text-white">1 means perfectly balanced</span> contribution and lower values
                flag overloaded or idle members.
              </p>
              <div className="mt-6 p-4 rounded-2xl bg-black/40 border border-white/5 font-mono text-xs text-[#F8CCAA] overflow-x-auto">
                F = (Σ xᵢ)² / (n · Σ xᵢ²)
                <span className="block mt-2 text-[#525871] text-[10px]">xᵢ = contribution score of member i · n = member count</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {fairnessPoints.map((point, i) => (
                <motion.div
                  key={point.label}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="flex items-center justify-between gap-4 p-4 rounded-xl border border-white/5 bg-white/[0.02]"
                >
                  <span className="text-white text-xs font-medium">{point.label}</span>
                  <span className="text-[#857C91] text-[11px] font-light text-right">{point.detail}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Architecture diagram */}
        <section className="mb-24">
          <motion.div {...reveal} className="text-center mb-14">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">System Design</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              Architecture at a <span className="text-[#F2C1A3] italic">Glance</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
            {architectureLayers.map((layer, i) => (
              <motion.div
                key={layer.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.45 }}
                className={`relative p-6 rounded-2xl border ${layer.color} bg-[#0e1017]/90 backdrop-blur-sm flex flex-col gap-4`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${layer.dot} animate-pulse`} />
                  <span className="text-white text-sm font-medium">{layer.title}</span>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#857C91]">{layer.subtitle}</span>
                <ul className="flex flex-col gap-2 border-t border-white/5 pt-4">
                  {layer.items.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-[11px] text-[#a6a4b1] font-light">
                      <span className={`w-1 h-1 rounded-full ${layer.dot} opacity-60`} />
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Academic hubs */}
        <motion.section {...reveal} className="mb-24">
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-8 md:p-12">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#F8CCAA]">For Universities</span>
                <h2 className="mt-3 text-3xl md:text-4xl font-light font-serif text-white tracking-tight">
                  Academic Hubs <span className="text-[#F8CCAA] italic">Observatory</span>
                </h2>
              </div>
              <Link href="/hubs" className="text-xs text-[#F8CCAA] hover:text-white transition flex items-center gap-1">
                Explore hubs <ArrowRight size={12} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {hubs.map((hub, i) => (
                <motion.div
                  key={hub}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06, duration: 0.35 }}
                  className="flex items-center gap-3 p-4 rounded-xl border border-white/5 bg-[#0e1017]/60 hover:border-[#F8CCAA]/30 transition-colors"
                >
                  <GraduationCap size={15} className="text-[#F8CCAA] shrink-0" />
                  <span className="text-[#c5c2ce] text-xs font-light">{hub}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Mission principles */}
        <section className="mb-24">
          <motion.div {...reveal} className="text-center mb-14">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#CD9FA0]">Our Mission</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              Principles We Build <span className="text-[#CD9FA0] italic">On</span>
            </h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {missionCards.map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                whileHover={{ y: -6 }}
                className="p-6 rounded-2xl border border-white/10 bg-white/[0.02] flex flex-col gap-4"
              >
                <div className={`w-10 h-10 rounded-xl ${card.glow} border border-white/5 flex items-center justify-center`}>
                  <card.icon size={16} className={card.color} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-white text-sm font-medium">{card.title}</span>
                  <span className="text-[#857C91] text-xs font-light leading-relaxed">{card.desc}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Tech stack table - full width, aligned */}
        <section className="mb-24">
          <motion.div {...reveal} className="text-center mb-14">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#857C91]">Engineering</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              Tech Stack
            </h2>
          </motion.div>

          <motion.div {...reveal} className="w-full rounded-3xl border border-white/10 overflow-hidden bg-[#0e1017]/60 backdrop-blur-sm">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.03] border-b border-white/10">
                  <th className="w-[22%] px-6 py-4 text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Layer</th>
                  <th className="w-[33%] px-6 py-4 text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Technology</th>
                  <th className="w-[45%] px-6 py-4 text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {techStackRows.map((row, i) => (
                  <tr
                    key={row[0]}
                    className="border-b border-white/[0.06] last:border-b-0 odd:bg-white/[0.015] hover:bg-[#F2C1A3]/[0.04] transition-colors duration-200"
                  >
                    <td className="px-6 py-4 text-xs font-mono text-[#857C91] align-top">{row[0]}</td>
                    <td className="px-6 py-4 text-xs font-medium text-white align-top">{row[1]}</td>
                    <td className="px-6 py-4 text-xs font-light text-[#a6a4b1] align-top">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        </section>

        {/* Product kit — downloadable PDFs */}
        <section className="mb-24">
          <motion.div {...reveal} className="text-center mb-14">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Product Kit</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              Take ContriTrack <span className="text-[#F2C1A3] italic">With You</span>
            </h2>
            <p className="mt-4 max-w-2xl mx-auto text-sm text-[#857C91] leading-relaxed">
              Two print-ready PDFs — hand the deck to a professor, pin the flyer where your team already gathers.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {pressKitItems.map((item, i) => (
              <motion.a
                key={item.file}
                href={item.href}
                download={item.file}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                whileHover={{ y: -6 }}
                className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-7 md:p-8 transition-all duration-300 ${item.borderHover} ${item.shadowHover}`}
              >
                {/* shine sweep on hover */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.07] to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                {/* corner glow */}
                <span className={`pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full blur-[60px] opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${item.glow}`} />

                <div className="relative flex items-start justify-between gap-4">
                  <motion.div
                    whileHover={{ rotate: -6, scale: 1.08 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${item.glow}`}
                  >
                    <item.icon size={20} className={item.accent} />
                  </motion.div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#6f6a7d] border border-white/8 rounded-full px-2.5 py-1">
                    {item.eyebrow}
                  </span>
                </div>

                <h3 className="relative mt-6 font-serif text-2xl font-light text-white">{item.title}</h3>
                <p className="relative mt-2.5 text-sm font-light leading-relaxed text-[#857C91]">{item.desc}</p>

                <span className="relative mt-7 inline-flex items-center gap-2 text-xs font-medium text-white">
                  {item.cta}
                  <motion.span
                    animate={{ y: [0, 3, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }}
                    className={item.accent}
                  >
                    <Download size={14} />
                  </motion.span>
                  <ArrowRight
                    size={13}
                    className="text-[#857C91] transition-all duration-300 group-hover:translate-x-1 group-hover:text-white"
                  />
                </span>
              </motion.a>
            ))}
          </div>
        </section>

        {/* CTA */}
        <motion.div
          {...reveal}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl p-10 md:p-16 border border-[#F2C1A3]/20 bg-gradient-to-b from-[#F2C1A3]/5 to-[#11121b] shadow-[0_0_40px_rgba(242,193,163,0.06)]"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-2xl">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Ready to start?</span>
              <h3 className="mt-2 text-2xl md:text-3xl font-light font-serif text-white leading-tight">
                Bring transparency to your team
              </h3>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/auth?mode=signup"
                className="px-8 py-3.5 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-semibold text-sm tracking-wider flex items-center justify-center gap-2 btn-glow"
              >
                Create Account <ArrowRight size={12} />
              </Link>
              <Link
                href="/docs"
                className="px-8 py-3.5 rounded-full border border-white/10 text-white font-semibold text-sm tracking-wider flex items-center justify-center gap-2 hover:bg-white/5 transition"
              >
                Read API Docs <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
