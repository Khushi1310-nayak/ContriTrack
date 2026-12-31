"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, GitBranch, Sparkles } from "lucide-react";
import { CHANGELOG_VERSIONS } from "@/lib/changelog-data";

const GROUP_STYLES: Array<{ key: "added" | "changed" | "fixed"; label: string; action?: never }> = [
  { key: "added", label: "Added" },
  { key: "changed", label: "Changed" },
  { key: "fixed", label: "Fixed" },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[#07080b] text-white relative overflow-x-hidden">
      {/* Ambient sunset glows, same family as /docs */}
      <div className="absolute top-[-200px] right-[-100px] w-[800px] h-[800px] rounded-full bg-[#F2C1A3]/[0.025] blur-[180px] pointer-events-none" />
      <div className="absolute bottom-[-100px] left-[-200px] w-[800px] h-[800px] rounded-full bg-[#CD9FA0]/[0.015] blur-[220px] pointer-events-none" />

      {/* Header — mirrors /docs so the tabs feel like one product */}
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.04] bg-[#07080b]/80 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex items-end gap-[3px] h-6 w-6 rounded-lg bg-[#F8CCAA]/10 border border-[#F8CCAA]/20 p-1.5 justify-center">
              <span className="w-[3px] h-1.5 bg-[#CD9FA0] rounded-full" />
              <span className="w-[3px] h-3.5 bg-[#F2C1A3] rounded-full" />
              <span className="w-[3px] h-2.5 bg-[#F8CCAA] rounded-full" />
            </div>
            <span className="font-semibold tracking-wider text-sm font-serif">
              ContriTrack <span className="text-[#F8CCAA] font-mono text-[8px] font-light border border-[#F8CCAA]/20 px-1.5 py-0.5 rounded ml-1 bg-[#F8CCAA]/5">CONSOLE</span>
            </span>
          </Link>
          <div className="h-4 w-[1px] bg-white/10 hidden md:block" />
          <nav className="hidden md:flex items-center gap-1.5 bg-white/[0.02] border border-white/[0.05] p-1 rounded-full text-[11px] font-mono">
            <Link href="/docs" className="px-4 py-1.5 rounded-full text-[#8e94a0] hover:text-white transition">API Reference</Link>
            <Link href="/docs" className="px-4 py-1.5 rounded-full text-[#8e94a0] hover:text-white transition">Developer Console</Link>
            <Link href="/docs" className="px-4 py-1.5 rounded-full text-[#8e94a0] hover:text-white transition">Diagnostics</Link>
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-bold shadow-[0_0_16px_rgba(242,193,163,0.35)]">
              <Sparkles size={12} /> Changelog
            </span>
          </nav>
        </div>
        <Link
          href="/dashboard"
          className="px-4 py-2 rounded-full bg-gradient-to-r from-[#F2C1A3]/20 to-[#F8CCAA]/20 border border-[#F8CCAA]/30 hover:border-[#F8CCAA]/50 text-[10px] font-mono tracking-wider transition"
        >
          Dashboard
        </Link>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="pt-14 pb-12 text-center"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 text-[10px] font-mono uppercase tracking-[0.22em] text-[#F8CCAA]">
            <GitBranch size={12} /> Changelog
          </span>
          <h1 className="mt-6 text-4xl md:text-6xl font-serif font-light tracking-tight leading-[1.08]">
            What&rsquo;s <span className="text-[#F2C1A3] italic">new</span>, release by release.
          </h1>
          <p className="mt-5 max-w-xl mx-auto text-sm font-light leading-relaxed text-[#8e94a0]">
            Every notable change to ContriTrack — from the first production release to today.
            Format follows Keep a Changelog; versions follow Semantic Versioning.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {CHANGELOG_VERSIONS.map((r) => (
              <a
                key={r.version}
                href={`#v${r.version}`}
                className={`px-3 py-1.5 rounded-full text-[11px] font-mono transition ${
                  r.current
                    ? "bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-bold"
                    : "border border-white/10 text-[#8e94a0] hover:text-white hover:border-[#F2C1A3]/40"
                }`}
              >
                v{r.version}
              </a>
            ))}
          </div>
        </motion.div>

        {/* Timeline */}
        <div className="relative">
          <div className="absolute left-[7px] md:left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-[#F2C1A3]/50 via-white/10 to-transparent" />
          <div className="flex flex-col gap-8">
            {CHANGELOG_VERSIONS.map((release, idx) => (
              <motion.section
                key={release.version}
                id={`v${release.version}`}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, delay: idx * 0.04, ease: "easeOut" }}
                className="relative pl-10 md:pl-14 scroll-mt-28"
              >
                <span
                  className={`absolute left-0 md:left-1 top-3 h-4 w-4 rounded-full border-2 border-[#07080b] ${
                    release.current
                      ? "bg-gradient-to-br from-[#F2C1A3] to-[#F8CCAA] shadow-[0_0_14px_rgba(242,193,163,0.7)]"
                      : "bg-[#525871]"
                  }`}
                />
                <div
                  className={`rounded-3xl border p-6 md:p-8 transition-all duration-300 hover:-translate-y-1 ${
                    release.current
                      ? "border-[#F2C1A3]/35 bg-gradient-to-br from-[#F2C1A3]/[0.07] to-white/[0.015] shadow-[0_0_44px_rgba(242,193,163,0.08)] hover:border-[#F2C1A3]/55"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.035]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <h2 className="font-serif text-3xl md:text-4xl font-light">v{release.version}</h2>
                    {release.current && (
                      <span className="px-2.5 py-1 rounded-full text-[9px] font-mono uppercase tracking-widest font-bold bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] shadow-[0_0_14px_rgba(242,193,163,0.4)]">
                        Current
                      </span>
                    )}
                    <span className="ml-auto font-mono text-[10px] tracking-widest uppercase text-[#8e94a0]">{release.date}</span>
                  </div>

                  {GROUP_STYLES.map((group) => {
                    const lines = release[group.key];
                    if (!lines.length) return null;
                    const dot =
                      group.key === "added" ? "bg-emerald-300" : group.key === "changed" ? "bg-[#F8CCAA]" : "bg-[#CD9FA0]";
                    const labelColor =
                      group.key === "added" ? "text-emerald-300/90" : group.key === "changed" ? "text-[#F8CCAA]" : "text-[#CD9FA0]";
                    return (
                      <div key={group.key} className="mt-6">
                        <p className={`flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] uppercase mb-2.5 ${labelColor}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} /> {group.label}
                        </p>
                        <ul className="flex flex-col gap-2">
                          {lines.map((line) => (
                            <li key={line} className="flex gap-2.5 text-[13px] font-light leading-relaxed text-white/80">
                              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-white/30" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </motion.section>
            ))}
          </div>
        </div>

        {/* Footer nav */}
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-8">
          <Link href="/docs" className="inline-flex items-center gap-2 text-xs font-light text-[#857C91] hover:text-white transition">
            <ArrowLeft size={13} /> Back to API reference
          </Link>
          <Link href="/auth?mode=signup" className="inline-flex items-center gap-2 text-xs font-medium text-[#F2C1A3] border-b border-[#F2C1A3]/40 pb-1 hover:border-[#F2C1A3] transition">
            Try the current version free <ArrowRight size={13} />
          </Link>
        </div>
      </main>
    </div>
  );
}
