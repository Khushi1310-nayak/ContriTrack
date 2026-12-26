"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const members = [
  { name: "Aanya Sharma", role: "Lead developer", tasks: 14, commits: 48, pct: 34, bar: "#A9794F" },
  { name: "Rohan Mehta", role: "Backend", tasks: 11, commits: 36, pct: 27, bar: "#B18A8C" },
  { name: "Ishita Verma", role: "Frontend", tasks: 9, commits: 28, pct: 22, bar: "#8C8CA3" },
  { name: "Kunal Singh", role: "Testing", tasks: 5, commits: 12, pct: 12, bar: "#B4A99A" },
  { name: "Priya Nair", role: "Research", tasks: 2, commits: 5, pct: 5, bar: "#CDBFA8" },
];

export default function ExampleReport() {
  return (
    <section id="example-report" className="relative w-full max-w-6xl mx-auto px-6 py-16 md:py-24">
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 md:gap-16 items-start">
        {/* Editorial intro */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="md:sticky md:top-28"
        >
          <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-[#857C91] mb-5">
            Example report
          </p>
          <h2 className="font-serif text-4xl md:text-5xl font-normal text-white leading-[1.12] tracking-tight">
            See the work,
            <br />
            <span className="italic text-[#F8CCAA]">fairly measured.</span>
          </h2>
          <p className="mt-6 text-[#857C91] text-base font-light leading-relaxed max-w-sm">
            This is the output your team gets at the end of a sprint — who did
            what, how evenly the work was shared, and one honest suggestion
            before the deadline. No surprises on demo day.
          </p>
          <a
            href="/auth?mode=signup"
            className="group inline-flex items-center gap-2 mt-8 text-sm text-[#F2C1A3] border-b border-[#F2C1A3]/40 pb-1 hover:border-[#F2C1A3] transition-colors"
          >
            Generate your team&rsquo;s report
            <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
          </a>
          <p className="mt-4">
            <a href="/demo" className="text-xs font-light text-[#857C91] underline decoration-white/20 underline-offset-4 hover:text-white transition-colors">
              or explore the read-only sample workspace
            </a>
          </p>
        </motion.div>

        {/* The report — printed document */}
        <motion.article
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
          className="bg-[#FAF6EF] text-[#1B1C2B] rounded-sm shadow-[0_24px_60px_rgba(0,0,0,0.45)] px-7 py-8 md:px-10 md:py-10"
        >
          {/* Masthead */}
          <header className="flex items-baseline justify-between gap-4 pb-5 border-b border-[#1B1C2B]/15">
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#8A8272]">ContriTrack</p>
              <h3 className="font-serif text-2xl md:text-[28px] leading-tight mt-1.5">Sprint Contribution Report</h3>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#8A8272]">Report № 04</p>
              <p className="text-xs text-[#6E685C] mt-1 font-light">Team of five · Sprint 4</p>
            </div>
          </header>

          {/* Fairness index */}
          <div className="flex items-end justify-between gap-6 py-7 border-b border-[#E4DCCB]">
            <div>
              <p className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#8A8272] mb-2">
                Jain&rsquo;s Fairness Index
              </p>
              <p className="font-serif text-6xl md:text-7xl leading-none text-[#1B1C2B]">
                79<span className="text-3xl align-top text-[#A9794F]">%</span>
              </p>
            </div>
            <p className="hidden sm:block text-[13px] leading-relaxed text-[#6E685C] font-light max-w-[240px] pb-1">
              How evenly the work was shared this sprint. An activity
              indicator — not proof of complete contribution.
            </p>
          </div>
          <div className="h-[3px] bg-[#E9E2D2] mt-0">
            <div className="h-full bg-[#A9794F]" style={{ width: "79%" }} />
          </div>

          {/* Table */}
          <table className="w-full mt-7 text-left">
            <thead>
              <tr className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#8A8272]">
                <th className="font-normal pb-3 pr-4">Member</th>
                <th className="font-normal pb-3 pr-4 text-right hidden sm:table-cell">Tasks</th>
                <th className="font-normal pb-3 pr-4 text-right hidden sm:table-cell">Commits</th>
                <th className="font-normal pb-3 text-right">Share</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.name} className="border-t border-[#E9E2D2]">
                  <td className="py-3.5 pr-4">
                    <p className="text-[15px] font-normal leading-tight">{m.name}</p>
                    <p className="text-xs text-[#8A8272] font-light mt-0.5">{m.role}</p>
                  </td>
                  <td className="py-3.5 pr-4 text-right text-sm font-light text-[#4A463C] tabular-nums hidden sm:table-cell">{m.tasks}</td>
                  <td className="py-3.5 pr-4 text-right text-sm font-light text-[#4A463C] tabular-nums hidden sm:table-cell">{m.commits}</td>
                  <td className="py-3.5 text-right align-top">
                    <span className="font-serif text-xl tabular-nums">{m.pct}%</span>
                    <span className="block h-[3px] w-16 ml-auto mt-1.5 bg-[#E9E2D2]">
                      <span className="block h-full" style={{ width: `${(m.pct / 34) * 100}%`, backgroundColor: m.bar }} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Reviewer's note */}
          <div className="mt-7 border-l-2 border-[#A9794F] pl-5 py-0.5">
            <p className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#8A8272] mb-1.5">
              Reviewer&rsquo;s note
            </p>
            <p className="font-serif italic text-[16px] leading-relaxed text-[#3A372F]">
              The workload is uneven: Priya (5%) and Kunal (12%) are carrying
              little this sprint while Aanya holds 34%. Reassign a task or two
              before Friday&rsquo;s deadline.
            </p>
          </div>

          {/* Colophon */}
          <div className="mt-8 pt-5 border-t border-[#1B1C2B]/15 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8A8272]">
              Sample report — demo data
            </p>
            <p className="text-xs font-light text-[#8A8272]">
              Yours is generated from real tasks, meetings &amp; recorded GitHub activity.
            </p>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
