"use client";

import React from "react";
import { motion } from "framer-motion";
import { Check, Github, Calendar, FileText, Activity, Clock, Shield } from "lucide-react";
import { getIconComponent } from "./DemoSlideContent";

/**
 * Small SVG icon used in slide visuals (inline to avoid extra imports).
 */
function UsersIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

/**
 * Per-slide visual mockup shown on the right side of the demo tour.
 * `type` maps to one of the six slides: workspace | github | kanban | insights | report
 */
type VisualType = "workspace" | "github" | "kanban" | "insights" | "report";

interface DemoSlideVisualProps {
  type: VisualType;
}

export function DemoSlideVisual({ type }: DemoSlideVisualProps) {
  return (
    <div className="w-full max-w-[420px] h-full flex flex-col items-center justify-center gap-4 relative">
      {type === "workspace" && <WorkspaceView />}
      {type === "github" && <GithubView />}
      {type === "kanban" && <KanbanView />}
      {type === "insights" && <InsightsView />}
      {type === "report" && <ReportView />}
    </div>
  );
}

/* ================= Individual View Components ================= */

function WorkspaceView() {
  return (
    <>
      <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-1">
        <UsersIcon className="w-5 h-5 text-[#d4af37]" />
      </div>
      <div className="rounded-xl border border-white/10 bg-[#12131e]/40 p-4 w-full h-32 flex flex-col gap-2">
        <div className="flex justify-between items-center text-[9px] font-mono text-[#525871]">
          <span>Workspace: CS-101 Team</span>
          <span className="text-[#d4af37]">Active</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {[
            ["Aanya Patel", "Lead"],
            ["Rohan Mehta", "Dev"],
            ["Kabir Singh", "Analyst"],
          ].map(([name, role], i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1, duration: 0.3 }}
              className="flex items-center gap-2 p-2 rounded-lg border border-white/5 text-[10px]"
            >
              <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center text-[9px] text-[#d4af37]">
                {name[0]}
              </div>
              <div className="flex-1">
                <span className="text-white font-light">{name}</span>
                <span className="text-[#857c91] text-[8px]">{role}</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-[#d4af37] animate-pulse" />
            </motion.div>
          ))}
        </div>
      </div>
      <div className="text-[10px] text-[#d4af37]/60 font-mono tracking-widest uppercase mt-1">
        creating workspace…
      </div>
    </>
  );
}

function GithubView() {
  return (
    <>
      <div className="flex items-center gap-4 mb-2">
        <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
          <Github className="w-5 h-5 text-[#b8b8b8]" />
        </div>
        <div className="flex items-center gap-1 text-[9px] font-mono text-[#857c91]">
          <span className="text-[#d4af37]">main</span> <span>/</span> <span>frontend</span>
        </div>
      </div>
      <div className="w-full h-32 rounded-xl border border-white/10 bg-[#12131e]/40 p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[9px] text-[#525871] font-mono">
          <span>Synced via OAuth</span>
          <span className="text-[#d4af37]">● Live</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5 h-full items-end">
          {[...Array(24)].map((_, i) => (
            <motion.div
              key={i}
              className="w-full rounded-sm bg-white/3"
              animate={{ height: [4, 14, 8, 4] }}
              transition={{
                repeat: Infinity,
                duration: 2.5,
                delay: (i % 6) * 0.2,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      </div>
      <div className="text-[10px] text-[#b8b8b8]/60 font-mono tracking-widest uppercase mt-1">
        auto-syncing commits…
      </div>
    </>
  );
}

function KanbanView() {
  return (
    <>
      <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-1">
        <Clock className="w-5 h-5 text-[#c9a227]" />
      </div>
      <div className="flex gap-2 w-full h-32 rounded-xl border border-white/10 bg-[#12131e]/40 p-2 overflow-hidden">
        {[
          { title: "To Do", color: "border-white/5", item: "Draft report" },
          { title: "In Progress", color: "border-white/5", item: "OAuth sync" },
          { title: "Done", color: "border-[#d4af37]/20 bg-[#d4af37]/[0.02]", item: "Kanban board" },
        ].map((col, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.3 }}
            className={`flex-1 flex flex-col gap-1.5 rounded-lg border p-2 ${col.color} bg-[#12131e]/20`}
          >
            <span className="text-[8px] uppercase tracking-widest text-[#525871] font-mono text-left block mb-1">
              {col.title}
            </span>
            <div className="flex-1 p-1.5 rounded border border-white/5 bg-white/3 text-[9px] text-[#857c91] font-light">
              {col.item}
            </div>
            {i === 2 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="mt-1 flex items-center gap-1 text-[9px] text-[#d4af37] font-medium"
              >
                <Check size={8} /> Synced
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
      <div className="text-[10px] text-[#c9a227]/60 font-mono tracking-widest uppercase mt-1">
        organizing tasks…
      </div>
    </>
  );
}

function InsightsView() {
  return (
    <>
      <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-1">
        <Shield className="w-5 h-5 text-[#d4af37]" />
      </div>
      <div className="flex flex-col items-center gap-4 w-full h-32 rounded-xl border border-white/10 bg-[#12131e]/40 p-4">
        <div className="relative w-20 h-20">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="20" cy="20" r="16" stroke="rgba(255,255,255,0.05)" strokeWidth="4" fill="transparent" />
            <motion.circle
              cx="20"
              cy="20"
              r="16"
              stroke="#d4af37"
              strokeWidth="4"
              fill="transparent"
              strokeDasharray={100}
              initial={{ strokeDashoffset: 100 }}
              animate={{ strokeDashoffset: 22 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm font-serif text-white">78%</span>
            <span className="text-[8px] text-[#525871] uppercase tracking-widest">engagement</span>
          </div>
        </div>
        <div className="flex gap-3 text-[9px]">
          {[
            ["Aanya", "#d4af37"],
            ["Rohan", "#c9a227"],
            ["Kabir", "#b8b8b8"],
          ].map(([name, color], i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.15, duration: 0.3 }}
              className="flex flex-col items-center gap-0.5"
            >
              <div className="w-2 h-2 rounded-full bg-white/5" />
              <span className={`text-white/80 font-light text-[9px] ${color}`}>{name}</span>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="text-[10px] text-[#d4af37]/60 font-mono tracking-widest uppercase mt-1">
        measuring contributions…
      </div>
    </>
  );
}

function ReportView() {
  return (
    <>
      <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-1">
        <FileText className="w-5 h-5 text-[#b8b8b8]" />
      </div>
      <div className="w-full h-32 rounded-xl border border-[#d4af37]/20 bg-[#12131e]/40 p-3 relative overflow-hidden flex flex-col">
        <div className="flex justify-between items-center mb-1">
          <span className="text-[8px] text-[#d4af37] font-serif font-medium">Certified Audit</span>
          <span className="text-[8px] text-[#857c91] font-mono">Verified</span>
        </div>
        <div className="flex-1 flex flex-col gap-1 text-[8px] text-[#857c91] font-light">
          <div className="h-1 w-12 bg-white/5 rounded" />
          <div className="h-1 w-18 bg-white/3 rounded" />
          <div className="h-1 w-10 bg-white/5 rounded" />
          <div className="mt-2 h-1 w-full bg-gradient-to-r from-[#d4af37] to-[#c9a227] rounded" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="absolute bottom-1 right-1 flex items-center gap-1 text-[#d4af37] text-[8px] font-medium"
        >
          <Check size={7} /> Exported
        </motion.div>
      </div>
      <div className="text-[10px] text-[#b8b8b8]/60 font-mono tracking-widest uppercase mt-1">
        generating pdf report…
      </div>
    </>
  );
}
