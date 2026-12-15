"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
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
  CheckCircle2,
  Zap,
  Award,
  Activity as ActivityIcon,
  PieChart,
} from "lucide-react";

const timelineSteps = [
  {
    step: "01",
    title: "Problem Identified",
    desc: "Group projects suffer from unequal work distribution and zero visibility into real contributions.",
    icon: Clock,
    color: "border-[#F2C1A3]/30 text-[#F2C1A3]",
  },
  {
    step: "02",
    title: "Telemetry Engine Built",
    desc: "Real GitHub sync, Kanban tracking, and Jain's Fairness Index to measure effort objectively.",
    icon: Github,
    color: "border-[#F8CCAA]/30 text-[#F8CCAA]",
  },
  {
    step: "03",
    title: "Launched for Students",
    desc: "ContriTrack goes live — helping college teams bring transparency and fairness to collaboration.",
    icon: Sparkles,
    color: "border-[#CD9FA0]/30 text-[#CD9FA0]",
  },
  {
    step: "04",
    title: "Professor & Admin Tools",
    desc: "Faculty oversight dashboards, academic hubs, and certified contribution reports.",
    icon: Shield,
    color: "border-[#857C91]/30 text-[#857C91]",
  },
];

const missionCards = [
  {
    icon: Eye,
    title: "Transparency",
    desc: "Complete visibility for everyone. Every sync, task transition, and checkmark is logged and open to review.",
    color: "text-[#F2C1A3]",
    glow: "bg-[#F2C1A3]/20",
  },
  {
    icon: Shield,
    title: "Accountability",
    desc: "Define roles, own tasks. Deep GitHub sync tracks real pacing so credits mirror real contributions.",
    color: "text-[#F8CCAA]",
    glow: "bg-[#F8CCAA]/20",
  },
  {
    icon: Users,
    title: "Collaboration",
    desc: "Break unequal work silos. Responsive Kanban columns and shared workspaces simplify teamwork.",
    color: "text-[#CD9FA0]",
    glow: "bg-[#CD9FA0]/20",
  },
  {
    icon: Award,
    title: "Academic Integrity",
    desc: "Evidence-backed contribution reports professors can trust — no guessing who did what.",
    color: "text-[#F2C1A3]",
    glow: "bg-[#F2C1A3]/20",
  },
];

const techStackRows = [
  ["Framework", "Next.js 15 App Router", "Server Components & Server Actions"],
  ["Language", "TypeScript (Strict Mode)", "Type-safe full-stack development"],
  ["Database", "PostgreSQL (Supabase)", "Prisma ORM with Row-Level Security"],
  ["Auth", "Firebase Auth", "Secure session management with JWT"],
  ["Styling", "Tailwind CSS v4", "Utility-first design system"],
  ["Animation", "Framer Motion", "Cinematic transitions and micro-interactions"],
  ["Deploy", "Vercel", "Edge-optimized global distribution"],
];

// How ContriTrack works - visual flow diagram steps
const flowSteps = [
  { num: "1", title: "Create Workspace", desc: "Invite teammates and set up your project space.", icon: Users, color: "text-[#F2C1A3]" },
  { num: "2", title: "Connect GitHub", desc: "Sync commits, PRs, and activity automatically via OAuth.", icon: Github, color: "text-[#F8CCAA]" },
  { num: "3", title: "Track Tasks", desc: "Kanban board with backlog, todo, in-progress, done states.", icon: ActivityIcon, color: "text-[#CD9FA0]" },
  { num: "4", title: "Measure Contributions", desc: "Jain's Fairness Index calculates who contributed and how much.", icon: PieChart, color: "text-[#F2C1A3]" },
  { num: "5", title: "Export Reports", desc: "Generate certified PDF reports with contribution proof for professors.", icon: FileText, color: "text-[#F8CCAA]" },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#11121b] text-white relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />
      <div className="absolute top-[40%] left-[20%] w-[500px] h-[500px] rounded-full bg-[#525871]/8 blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20 md:py-32">
        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-24"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 text-[10px] font-medium text-[#F2C1A3] uppercase tracking-wider">
            <Sparkles size={14} className="mr-1" /> About ContriTrack
          </span>
          <h1 className="mt-6 text-5xl md:text-7xl font-light font-serif text-white tracking-tight leading-[1.05]">
            Built for <span className="text-[#F2C1A3] italic">Fair</span> Collaboration
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-[#857C91] text-lg leading-relaxed">
            ContriTrack was created to fix group projects without accountability. We trace real effort so every teammate gets the credit they actually earned.
          </p>
        </motion.div>

        {/* How It Works - Visual Flow */}
        <section className="mb-24 relative">
          <div className="text-center mb-16">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">How It Works</span>
            <h2 className="text-3xl md:text-5xl font-light font-serif text-white tracking-tight">
              From Idea to Verified Contribution
            </h2>
          </div>
          <div className="relative w-full max-w-4xl mx-auto">
            <div className="absolute inset-0 h-[2px] bg-gradient-to-r from-[#F2C1A3]/20 via-[#CD9FA0]/30 to-[#857C91]/10 rounded-full" />
            {flowSteps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                className="relative z-10 mb-16 flex items-center gap-6 last:mb-0"
              >
                {/* Step Circle */}
                <div className="relative w-14 h-14 rounded-full border-2 border-[#F2C1A3]/30 bg-[#11121b]/80 flex items-center justify-center text-[#F2C1A3] font-bold font-mono text-sm shadow-[0_0_20px_rgba(242,193,163,0.15)]">
                  {step.num}
                </div>
                {/* Icon */}
                <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-[16px] ${step.color} shadow-sm">
                  <step.icon size={18} />
                </div>
                {/* Content */}
                <div className="flex flex-col gap-1">
                  <span className="text-white font-light text-sm">{step.title}</span>
                  <span className="text-[#857C91] text-xs font-light leading-relaxed">{step.desc}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Mission Grid */}
        <section className="mb-24 relative">
          <div className="text-center mb-12">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#CD9FA0]">Our Mission</span>
            <h2 className="text-3xl md:text-4xl font-light font-serif text-white tracking-tight">
              Principles We Build On
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {missionCards.map((card, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                whileHover={{ y: -8 }}
                className="p-6 rounded-3xl border border-white/10 bg-[#0e1017]/80 backdrop-blur-xl flex flex-col gap-3"
              >
                <div className={`p-2.5 rounded-xl ${card.glow} flex items-center justify-center`}>
                  <card.icon size={16} className={card.color} />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-white font-light text-sm">{card.title}</span>
                  <span className="text-[#857C91] text-xs font-light leading-relaxed">{card.desc}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Timeline */}
        <section className="mb-24 relative">
          <div className="text-center mb-12">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#857C91]">Our Journey</span>
            <h2 className="text-3xl md:text-4xl font-light font-serif text-white tracking-tight">
              Timeline
            </h2>
          </div>
          <div className="relative max-w-3xl mx-auto">
            <div className="absolute left-[48px] top-0 bottom-[60px] w-[1.5px] bg-gradient-to-b from-[#F2C1A3]/30 via-[#CD9FA0]/30 to-transparent" />
            {timelineSteps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.2, duration: 0.5 }}
                className="relative pl-16 mb-16 last:mb-0"
              >
                <div className="absolute left-[42px] top-2 z-10 w-[16px] h-[16px] rounded-full bg-[#11121b] border-2 border-[#F2C1A3] flex items-center justify-center text-[9px] font-bold text-[#F2C1A3]">
                  {step.step}
                </div>
                <div className="flex items-start gap-4">
                  <div className={`p-2 rounded-xl ${step.color} flex items-center justify-center shrink-0`}>
                    <step.icon size={14} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-white font-light text-sm">{step.title}</span>
                    <span className="text-[#857C91] text-xs font-light">{step.desc}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Tech Stack Table */}
        <section className="mb-24 relative">
          <div className="text-center mb-12">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#857C91]">Engineering</span>
            <h2 className="text-3xl md:text-4xl font-light font-serif text-white tracking-tight">
              Built with Modern Tools
            </h2>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full text-left border-collapse border border-white/10 rounded-3xl overflow-hidden bg-[#0e1017]/40 backdrop-blur-sm">
              <thead>
                <tr className="bg-white/[0.02] border-b border-white/5">
                  <th className="p-4 text-[10px] font-mono uppercase tracking-widest text-[#857C91]">Layer</th>
                  <th className="p-4 text-[10px] font-mono uppercase tracking-widest text-[#857C91]">Technology</th>
                  <th className="p-4 text-[10px] font-mono uppercase tracking-widest text-[#857C91]">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {techStackRows.map((row, i) => (
                  <tr
                    key={i}
                    className="border-b border-white/5 hover:bg-white/[0.01] transition"
                  >
                    <td className="p-4 text-xs font-light text-[#857C91] font-mono">{row[0]}</td>
                    <td className="p-4 text-xs font-medium text-white">{row[1]}</td>
                    <td className="p-4 text-xs font-light text-[#857C91]">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="relative rounded-3xl p-10 md:p-16 border border-[#F2C1A3]/20 bg-gradient-to-b from-[#F2C1A3]/5 to-[#11121b] shadow-[0_0_40px_rgba(242,193,163,0.06)]"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-2xl">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2C1A3]">Ready to start?</span>
              <h3 className="mt-2 text-2xl font-light font-serif text-white leading-tight">
                Build transparent teams today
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
