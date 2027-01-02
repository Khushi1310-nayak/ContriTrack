"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Plus, RotateCcw, Scale, Trash2 } from "lucide-react";

interface Row {
  name: string;
  commits: number;
  prs: number;
  tasks: number;
  meetings: number;
}

const SAMPLE: Row[] = [
  { name: "Aanya Sharma", commits: 48, prs: 6, tasks: 14, meetings: 6 },
  { name: "Rohan Mehta", commits: 36, prs: 4, tasks: 11, meetings: 6 },
  { name: "Ishita Verma", commits: 28, prs: 3, tasks: 9, meetings: 5 },
  { name: "Kunal Singh", commits: 12, prs: 1, tasks: 5, meetings: 4 },
  { name: "Priya Nair", commits: 5, prs: 0, tasks: 2, meetings: 3 },
];

// Same weights ContriTrack uses for contribution scores.
const WEIGHTS = { commits: 10, prs: 25, tasks: 15, meetings: 10 };
const BAR_COLORS = ["#A9794F", "#B18A8C", "#8C8CA3", "#B4A99A", "#CDBFA8", "#7E8CA3", "#9A7B8C", "#8FA08A"];

function scoreOf(r: Row) {
  return r.commits * WEIGHTS.commits + r.prs * WEIGHTS.prs + r.tasks * WEIGHTS.tasks + r.meetings * WEIGHTS.meetings;
}

export default function FairnessIndexPage() {
  const [rows, setRows] = useState<Row[]>(SAMPLE);

  const { fairness, scores, total, maxScore } = useMemo(() => {
    const scores = rows.map(scoreOf);
    const sum = scores.reduce((a, b) => a + b, 0);
    const sumSq = scores.reduce((a, b) => a + b * b, 0);
    const fairness = sumSq > 0 ? Math.round(((sum * sum) / (rows.length * sumSq)) * 100) : 100;
    return { fairness, scores, total: sum, maxScore: Math.max(...scores, 1) };
  }, [rows]);

  const update = (i: number, field: keyof Row, value: string) => {
    setRows((prev) =>
      prev.map((r, idx) => {
        if (idx !== i) return r;
        if (field === "name") return { ...r, name: value };
        const num = Math.max(0, Math.min(99999, parseInt(value || "0", 10) || 0));
        return { ...r, [field]: num };
      })
    );
  };

  const addRow = () => {
    if (rows.length >= 12) return;
    setRows((prev) => [...prev, { name: `Member ${prev.length + 1}`, commits: 0, prs: 0, tasks: 0, meetings: 0 }]);
  };

  const removeRow = (i: number) => {
    if (rows.length <= 2) return;
    setRows((prev) => prev.filter((_, idx) => idx !== i));
  };

  const inputCls =
    "w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-sm text-white tabular-nums outline-none focus:border-[#F2C1A3]/50 transition text-center";

  return (
    <main className="min-h-screen bg-[#11121b] text-white relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />

      <header className="relative z-10 max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal.svg" alt="ContriTrack" width={160} height={24} className="h-6 w-auto" />
        </Link>
        <nav className="flex items-center gap-3 text-xs font-light">
          <Link href="/demo" className="hidden sm:inline text-[#857C91] hover:text-white transition">Live demo</Link>
          <Link
            href="/auth?mode=signup"
            className="px-4 py-2 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-semibold hover:shadow-[0_0_18px_rgba(242,193,163,0.4)] transition"
          >
            Create free account
          </Link>
        </nav>
      </header>

      <div className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-center pt-10 pb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 text-[10px] font-medium text-[#F2C1A3] uppercase tracking-wider">
            <Scale size={12} /> Fairness calculator
          </span>
          <h1 className="mt-6 text-4xl md:text-6xl font-light font-serif tracking-tight leading-[1.08]">
            Jain&rsquo;s Fairness Index,
            <br />
            <span className="text-[#F2C1A3] italic">made visual.</span>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-[#857C91] text-base leading-relaxed">
            Enter each member&rsquo;s commits, pull requests, completed tasks and meetings attended.
            The calculator applies the exact same scoring ContriTrack uses — and shows whether your
            group project&rsquo;s work is shared fairly, before demo day does.
          </p>
        </motion.div>

        {/* Calculator */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55 }}
          className="rounded-3xl border border-white/[0.08] bg-white/[0.025] backdrop-blur-sm p-5 md:p-7"
        >
          <div className="grid grid-cols-[1.6fr_repeat(4,0.8fr)_auto] gap-2 px-1 pb-3 font-mono text-[9px] md:text-[10px] tracking-[0.18em] uppercase text-[#857C91]">
            <span>Member</span>
            <span className="text-center">Commits</span>
            <span className="text-center">PRs</span>
            <span className="text-center">Tasks done</span>
            <span className="text-center">Meetings</span>
            <span className="w-8" />
          </div>

          <div className="flex flex-col gap-2.5">
            {rows.map((row, i) => (
              <div key={i} className="grid grid-cols-[1.6fr_repeat(4,0.8fr)_auto] gap-2 items-center">
                <input
                  value={row.name}
                  onChange={(e) => update(i, "name", e.target.value)}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-[#F2C1A3]/50 transition min-w-0"
                  aria-label={`Member ${i + 1} name`}
                />
                {(["commits", "prs", "tasks", "meetings"] as const).map((field) => (
                  <input
                    key={field}
                    type="number"
                    min={0}
                    value={row[field]}
                    onChange={(e) => update(i, field, e.target.value)}
                    className={inputCls}
                    aria-label={`${row.name} ${field}`}
                  />
                ))}
                <button
                  onClick={() => removeRow(i)}
                  disabled={rows.length <= 2}
                  aria-label={`Remove ${row.name}`}
                  className="h-9 w-8 flex items-center justify-center rounded-lg text-[#857C91] hover:text-rose-300 hover:bg-white/[0.04] transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={addRow}
              disabled={rows.length >= 12}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/12 text-xs font-light text-white hover:border-[#F2C1A3]/50 transition disabled:opacity-40 cursor-pointer"
            >
              <Plus size={13} /> Add member
            </button>
            <button
              onClick={() => setRows(SAMPLE)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-light text-[#857C91] hover:text-white transition cursor-pointer"
            >
              <RotateCcw size={13} /> Reset sample
            </button>
            <span className="text-[11px] font-light text-[#6f6a7d]">Weights: commit ×10 · PR ×25 · task ×15 · meeting ×10</span>
          </div>

          {/* Result */}
          <div className="mt-8 rounded-2xl border border-[#F8CCAA]/20 bg-[#F8CCAA]/[0.05] px-6 py-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#857C91] mb-1.5">Fairness Index</p>
                <p className="font-serif text-6xl md:text-7xl leading-none">
                  {fairness}<span className="text-3xl align-top text-[#F8CCAA]">%</span>
                </p>
              </div>
              <p className="text-xs font-light text-[#857C91] leading-relaxed max-w-[260px] pb-1">
                {fairness >= 95
                  ? "Beautifully balanced — almost perfectly even shares."
                  : fairness >= 85
                    ? "Reasonably balanced, with small gaps worth a quick check-in."
                    : fairness >= 70
                      ? "Uneven — someone is carrying more. Worth rebalancing before the deadline."
                      : "Very uneven — one or two members are carrying the project. Rebalance tasks now."}
              </p>
            </div>
            <div className="h-[3px] bg-white/[0.08] mt-5 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] rounded-full"
                animate={{ width: `${fairness}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
            <p className="mt-3 font-mono text-[11px] text-[#6f6a7d]">
              Jain&rsquo;s Index = (Σx)² ÷ (n · Σx²) · x = each member&rsquo;s weighted score above
            </p>
          </div>

          {/* Per-member shares */}
          <div className="mt-7 flex flex-col gap-4">
            {rows.map((row, i) => {
              const share = total > 0 ? Math.round((scores[i] / total) * 100) : 0;
              return (
                <div key={i} className="flex items-center gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.04] border border-white/10 text-xs font-medium">
                    {row.name.split(" ").map((p) => p[0]).slice(0, 2).join("") || "?"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-light truncate">{row.name || `Member ${i + 1}`}</p>
                      <p className="text-xs font-light text-[#857C91] tabular-nums shrink-0">
                        score {scores[i]} · <span className="text-white">{share}%</span>
                      </p>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }}
                        animate={{ width: `${maxScore > 0 ? (scores[i] / maxScore) * 100 : 0}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Explanation */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55 }}
          className="mt-14 flex flex-col gap-6"
        >
          <h2 className="font-serif text-3xl font-light">Reading the result, honestly</h2>
          <p className="text-sm font-light leading-relaxed text-[#c9c4d4]">
            Jain&rsquo;s Fairness Index runs from just above 0% (one person did everything) to 100% (perfectly equal).
            ContriTrack computes it from <em>recorded</em> activity — GitHub commits and pull requests,
            completed Kanban tasks, and meeting attendance — weighted 10 / 25 / 15 / 10 respectively.
          </p>
          <p className="text-sm font-light leading-relaxed text-[#c9c4d4]">
            Treat it as an <strong className="text-white font-medium">activity indicator, not proof of complete contribution</strong>:
            research, design, writing and pair work don&rsquo;t leave commits behind. That&rsquo;s exactly why ContriTrack
            pairs the index with meeting logs, self-assessment-friendly reports, and a reviewer&rsquo;s note —
            the number starts the conversation; the team finishes it.
          </p>
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-6 py-6">
            <p className="text-sm font-light leading-relaxed text-[#c9c4d4]">
              In ContriTrack this calculator runs itself: connect GitHub once, and every push, merged PR,
              completed task and attended meeting feeds the same math — with a full sprint report (PDF/CSV)
              your professor can verify.{" "}
              <Link href="/demo" className="text-[#F2C1A3] underline underline-offset-4 hover:text-[#F8CCAA]">Try the read-only demo</Link>
              {" "}or{" "}
              <Link href="/auth?mode=signup" className="inline-flex items-center gap-1 text-[#F2C1A3] underline underline-offset-4 hover:text-[#F8CCAA]">
                create a free workspace <ArrowRight size={12} />
              </Link>
            </p>
          </div>
        </motion.section>

        <footer className="mt-14 pt-6 border-t border-white/[0.06] text-center text-xs font-light text-[#857C91]">
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> ContriTrack · <Link href="/faq" className="hover:text-white transition">FAQ</Link> · <Link href="/" className="hover:text-white transition">Home</Link>
        </footer>
      </div>
    </main>
  );
}
