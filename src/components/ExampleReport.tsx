"use client";

import React from "react";
import { motion } from "framer-motion";
import { FileText, Sparkles, ArrowRight, Scale } from "lucide-react";

const members = [
  { name: "Aanya Sharma", tasks: 14, commits: 48, pct: 34, bar: "#F2C1A3" },
  { name: "Rohan Mehta", tasks: 11, commits: 36, pct: 27, bar: "#F8CCAA" },
  { name: "Ishita Verma", tasks: 9, commits: 28, pct: 22, bar: "#CD9FA0" },
  { name: "Kunal Singh", tasks: 5, commits: 12, pct: 12, bar: "#857C91" },
  { name: "Priya Nair", tasks: 2, commits: 5, pct: 5, bar: "#525871" },
];

export default function ExampleReport() {
  return (
    <section id="example-report" className="relative w-full max-w-5xl mx-auto px-6 py-12 md:py-24 text-center">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -z-10 h-[400px] w-[600px] rounded-full bg-[#F8CCAA] opacity-[0.04] blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/[0.02] border border-white/5 text-xs font-light text-[#857C91] mb-5"
      >
        See the output first
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="text-3xl md:text-5xl font-normal text-white mb-4 tracking-tight leading-tight max-w-2xl mx-auto font-serif"
      >
        This is what your <span className="text-[#F2C1A3] italic font-serif">team gets</span>
      </motion.h2>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="text-[#857C91] text-sm md:text-base font-light mb-12 max-w-xl mx-auto leading-relaxed"
      >
        A sample sprint report — who did what, how evenly the work was shared,
        and what to fix before the deadline. No guessing at demo day.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="text-left relative rounded-3xl border border-white/10 bg-[#171825]/60 backdrop-blur-md shadow-2xl overflow-hidden"
      >
        {/* Report header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 md:px-8 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2C1A3]/10 text-[#F2C1A3]">
              <FileText size={18} />
            </span>
            <div>
              <p className="text-white text-sm md:text-base font-medium">Sprint 4 — Contribution Report</p>
              <p className="text-[#857C91] text-xs font-light">Team of 5 · Tasks, meetings &amp; recorded GitHub activity</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-[10px] uppercase font-mono tracking-widest font-semibold border border-[#F8CCAA]/30 text-[#F8CCAA] bg-[#F8CCAA]/5">
            Sample
          </span>
        </div>

        <div className="px-6 md:px-8 py-6">
          {/* Fairness index */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 rounded-2xl border border-[#F8CCAA]/20 bg-[#F8CCAA]/[0.06] px-5 py-4 mb-6">
            <div className="flex items-center gap-3 shrink-0">
              <Scale size={20} className="text-[#F8CCAA]" />
              <span className="font-serif text-4xl text-[#F8CCAA]">79%</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium">Jain&rsquo;s Fairness Index</p>
              <div className="mt-2 h-2 rounded-full bg-white/[0.07] overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA]" style={{ width: "79%" }} />
              </div>
              <p className="text-[#857C91] text-xs font-light mt-2 leading-relaxed">
                How evenly work was shared this sprint. An activity indicator — not proof of complete contribution.
              </p>
            </div>
          </div>

          {/* Member rows */}
          <div className="flex flex-col gap-4">
            {members.map((m) => (
              <div key={m.name} className="flex items-center gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.04] border border-white/10 text-xs font-medium text-white">
                  {m.name.split(" ").map((p) => p[0]).join("")}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm text-white font-light truncate">{m.name}</p>
                    <p className="text-xs text-[#857C91] font-light shrink-0">
                      {m.tasks} tasks · {m.commits} commits · <span className="text-white">{m.pct}%</span>
                    </p>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${(m.pct / 34) * 100}%`, backgroundColor: m.bar }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* AI insight */}
          <div className="mt-6 flex gap-3 rounded-2xl border border-white/5 bg-white/[0.03] px-5 py-4">
            <Sparkles size={18} className="text-[#CD9FA0] shrink-0 mt-0.5" />
            <p className="text-sm font-light text-[#c9c4d4] leading-relaxed">
              <span className="text-white font-normal">AI insight:</span> Workload is uneven this sprint — Priya (5%) and
              Kunal (12%) are under-utilized while Aanya carries 34%. Consider reassigning a couple of tasks before the deadline.
            </p>
          </div>

          <p className="text-[#857C91] text-xs font-light mt-5 leading-relaxed">
            Sample report with demo data. Your report is generated from your team&rsquo;s real tasks, meetings and recorded GitHub activity — exportable as PDF for reviews.
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="mt-10"
      >
        <a
          href="/auth?mode=signup"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-xs font-semibold text-[#12131e] bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] hover:shadow-[0_0_25px_rgba(242,193,163,0.35)] transition"
        >
          Generate your team&rsquo;s report <ArrowRight size={14} />
        </a>
      </motion.div>
    </section>
  );
}
