"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lock, Sparkles } from "lucide-react";

const members = [
  { name: "Aanya Sharma", role: "Lead developer", tasks: 14, commits: 48, pct: 34, bar: "#A9794F" },
  { name: "Rohan Mehta", role: "Backend", tasks: 11, commits: 36, pct: 27, bar: "#B18A8C" },
  { name: "Ishita Verma", role: "Frontend", tasks: 9, commits: 28, pct: 22, bar: "#8C8CA3" },
  { name: "Kunal Singh", role: "Testing", tasks: 5, commits: 12, pct: 12, bar: "#B4A99A" },
  { name: "Priya Nair", role: "Research", tasks: 2, commits: 5, pct: 5, bar: "#CDBFA8" },
];

const kanban = [
  {
    title: "To Do",
    dot: "#857C91",
    cards: [
      { title: "Write project documentation", tag: "Docs", who: "PN", due: "Fri" },
      { title: "User testing — round 2", tag: "QA", who: "KS", due: "Mon" },
      { title: "Prepare demo video script", tag: "Media", who: "PN", due: "Tue" },
    ],
  },
  {
    title: "In Progress",
    dot: "#F8CCAA",
    cards: [
      { title: "Build feature: PDF report export", tag: "Feature", who: "AS", due: "Thu" },
      { title: "Fix auth redirect bug", tag: "Bug", who: "RM", due: "Wed" },
    ],
  },
  {
    title: "Completed",
    dot: "#6EE7A0",
    cards: [
      { title: "Setup GitHub sync", tag: "Infra", who: "IV", due: "Done" },
      { title: "Sprint planning meeting", tag: "Meeting", who: "AS", due: "Done" },
      { title: "Initial repository setup", tag: "Infra", who: "RM", due: "Done" },
    ],
  },
];

const attendance = [
  { name: "Aanya Sharma", got: 6, of: 6 },
  { name: "Rohan Mehta", got: 6, of: 6 },
  { name: "Ishita Verma", got: 5, of: 6 },
  { name: "Kunal Singh", got: 4, of: 6 },
  { name: "Priya Nair", got: 3, of: 6 },
];

const tabs = ["Overview", "Kanban Tasks", "Analytics", "Report"] as const;

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("");
}

export default function DemoPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");

  return (
    <div className="min-h-screen bg-[#12131e] text-white">
      {/* Read-only banner */}
      <div className="border-b border-[#F8CCAA]/20 bg-[#F8CCAA]/[0.06]">
        <div className="max-w-6xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs font-light text-[#F8CCAA]">
            <Lock size={13} /> Read-only sample workspace — dummy data, nothing here is saved.
          </p>
          <div className="flex items-center gap-4">
            <a href="/" className="inline-flex items-center gap-1.5 text-xs font-light text-[#857C91] hover:text-white transition">
              <ArrowLeft size={13} /> Back to home
            </a>
            <a
              href="/auth?mode=signup"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-[#12131e] bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] hover:shadow-[0_0_20px_rgba(242,193,163,0.35)] transition"
            >
              Create yours free <ArrowRight size={13} />
            </a>
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Workspace header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-[#857C91]">Sample workspace</p>
            <h1 className="font-serif text-4xl md:text-5xl font-normal mt-2">
              Capstone Project <span className="italic text-[#F8CCAA]">Group 4</span>
            </h1>
            <p className="text-[#857C91] text-sm font-light mt-2">Sprint 4 of 6 · 5 members · GitHub connected (sample data)</p>
          </div>
          <span className="px-3 py-1.5 rounded-full text-[10px] uppercase font-mono tracking-widest font-semibold border border-white/10 text-[#857C91]">
            Free plan · Sample
          </span>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-full text-xs font-medium tracking-wide transition ${
                tab === t
                  ? "bg-[#F2C1A3] text-[#12131e]"
                  : "border border-white/10 text-[#857C91] hover:text-white hover:border-white/25 bg-white/[0.02]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "Overview" && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Fairness Index", value: "79%", note: "Jain's index, this sprint" },
                { label: "Tasks completed", value: "41 / 48", note: "85% of sprint scope" },
                { label: "GitHub commits", value: "129", note: "Recorded activity" },
                { label: "Meetings held", value: "6 / 7", note: "1 rescheduled" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-white/5 bg-[#171825]/60 px-5 py-4">
                  <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#857C91]">{s.label}</p>
                  <p className="font-serif text-3xl mt-2">{s.value}</p>
                  <p className="text-xs font-light text-[#857C91] mt-1">{s.note}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-white/5 bg-[#171825]/60 px-6 py-6">
              <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#857C91] mb-5">Contribution share</p>
              <div className="flex flex-col gap-4">
                {members.map((m) => (
                  <div key={m.name} className="flex items-center gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.04] border border-white/10 text-xs font-medium">
                      {initials(m.name)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-sm font-light truncate">{m.name}</p>
                        <p className="text-xs text-[#857C91] font-light shrink-0 tabular-nums">{m.pct}%</p>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${(m.pct / 34) * 100}%`, backgroundColor: m.bar }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "Kanban Tasks" && (
          <div className="grid md:grid-cols-3 gap-4">
            {kanban.map((col) => (
              <div key={col.title} className="rounded-2xl border border-white/5 bg-[#141523]/60 p-4">
                <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] uppercase text-[#857C91] mb-4">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.dot }} /> {col.title}
                </p>
                <div className="flex flex-col gap-3">
                  {col.cards.map((c) => (
                    <div key={c.title} className="rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3 cursor-not-allowed">
                      <p className="text-sm font-light leading-snug">{c.title}</p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-[#F8CCAA] border border-[#F8CCAA]/25 rounded-full px-2 py-0.5">
                          {col.title === "Completed" && <Check size={10} />} {c.tag}
                        </span>
                        <span className="flex items-center gap-2 text-xs text-[#857C91] font-light">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.05] border border-white/10 text-[9px] font-medium text-white">{c.who}</span>
                          {c.due}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Analytics" && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#F8CCAA]/20 bg-[#F8CCAA]/[0.05] px-6 py-6">
              <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#857C91]">Jain&rsquo;s Fairness Index</p>
              <p className="font-serif text-6xl mt-3">79<span className="text-2xl align-top text-[#F8CCAA]">%</span></p>
              <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden mt-4">
                <div className="h-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA]" style={{ width: "79%" }} />
              </div>
              <p className="text-xs font-light text-[#857C91] leading-relaxed mt-4">
                How evenly work was shared this sprint. An activity indicator — not proof of complete contribution.
                Below 100% because Aanya (34%) and Priya (5%) are far from equal shares.
              </p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-[#171825]/60 px-6 py-6">
              <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#857C91] mb-5">Meeting attendance</p>
              <div className="flex flex-col gap-4">
                {attendance.map((a) => (
                  <div key={a.name} className="flex items-center gap-4">
                    <p className="text-sm font-light w-32 shrink-0 truncate">{a.name}</p>
                    <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div className="h-full rounded-full bg-[#CD9FA0]" style={{ width: `${(a.got / a.of) * 100}%` }} />
                    </div>
                    <p className="text-xs text-[#857C91] font-light tabular-nums shrink-0">{a.got}/{a.of}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "Report" && (
          <div className="rounded-2xl border border-white/5 bg-[#171825]/60 px-6 py-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-white/5">
              <p className="font-serif text-2xl">Sprint 4 — Contribution Report</p>
              <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#857C91]">Sample · Demo data</p>
            </div>
            <div className="flex flex-col divide-y divide-white/5">
              {members.map((m) => (
                <div key={m.name} className="flex items-center gap-4 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.04] border border-white/10 text-xs font-medium">{initials(m.name)}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-light truncate">{m.name} <span className="text-[#857C91] text-xs">· {m.role}</span></p>
                  </div>
                  <p className="hidden sm:block text-xs text-[#857C91] font-light tabular-nums">{m.tasks} tasks · {m.commits} commits</p>
                  <p className="font-serif text-xl tabular-nums w-14 text-right">{m.pct}%</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-5 py-4">
              <Sparkles size={18} className="text-[#CD9FA0] shrink-0 mt-0.5" />
              <p className="text-sm font-light text-[#c9c4d4] leading-relaxed">
                <span className="text-white font-normal">AI insight:</span> Workload is uneven this sprint — Priya (5%) and
                Kunal (12%) are under-utilized while Aanya carries 34%. Consider reassigning a couple of tasks before the deadline.
              </p>
            </div>
          </div>
        )}

        {/* Footer CTA */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-5">
          <p className="text-sm font-light text-[#857C91] text-center sm:text-left">
            This sample uses dummy data. Your workspace generates this from your team&rsquo;s real work.
          </p>
          <a
            href="/auth?mode=signup"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-[#12131e] bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] hover:shadow-[0_0_20px_rgba(242,193,163,0.35)] transition shrink-0"
          >
            Create your free workspace <ArrowRight size={13} />
          </a>
        </div>
      </main>
    </div>
  );
}
