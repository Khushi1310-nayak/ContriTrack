"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Play, 
  Pause, 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  Github, 
  Calendar, 
  FileText, 
  Activity, 
  Clock,
  Shield
} from "lucide-react";

/**
 * HeroVideo - Premium interactive video/slideshow embedded directly on the landing page.
 * 
 * Design notes:
 * - Premium dark palette (deep navy, charcoal, champagne/gold) — intentionally NOT the app's
 *   peach brand colors so it reads as a cinematic video, not UI chrome.
 * - Minimal text per slide (no crowding).
 * - Auto-plays with progress bar; fully controllable (play/pause, prev/next, dots).
 * - Each slide pairs a single headline + a lightweight animated visual mockup.
 */
export function HeroVideo() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const SLIDE_DURATION = 7000; // ms per slide
  const TOTAL_SLIDES = 5;

  // Prevent body scroll when focusing is not needed here (inline, so no-op safety)
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleNext = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % TOTAL_SLIDES);
    setProgress(0);
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
    setProgress(0);
  }, []);

  const selectSlide = useCallback((idx: number) => {
    setCurrentSlide(idx);
    setProgress(0);
  }, []);

  // Autoplay timer driving the "video" playhead
  useEffect(() => {
    if (!isPlaying || isHovered) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const interval = 100;
    const step = (interval / SLIDE_DURATION) * 100;

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext();
          return 0;
        }
        return prev + step;
      });
    }, interval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, isHovered, handleNext]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleNext, handlePrev]);

  const slides = [
    {
      badge: "01 / ORGANIZE",
      title: "Team Workspaces",
      line: "Assemble your group in one shared space with clear roles.",
      icon: Github,
      accent: "text-[#d4af37]",
    },
    {
      badge: "02 / SYNC",
      title: "GitHub Connection",
      line: "Auto-track commits, PRs, and activity — no manual logging.",
      icon: Activity,
      accent: "text-[#b8b8b8]",
    },
    {
      badge: "03 / PLAN",
      title: "Kanban Tasks",
      line: "Drag tasks across To Do, In Progress, Done boards.",
      icon: Clock,
      accent: "text-[#c9a227]",
    },
    {
      badge: "04 / MEASURE",
      title: "Contribution Insights",
      line: "See exactly who contributed, and how much.",
      icon: Calendar,
      accent: "text-[#d4af37]",
    },
    {
      badge: "05 / PROVE",
      title: "Professor-Ready Reports",
      line: "Export certified PDF audit reports with contribution proof.",
      icon: FileText,
      accent: "text-[#b8b8b8]",
    },
  ];

  return (
    <section
      id="hero-video"
      className="relative w-full min-h-[70vh] lg:min-h-[85vh] flex items-center justify-center overflow-hidden bg-[#0b0c10]"
    >
      {/* Premium ambient glows — deep navy / champagne, not app peach */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[#1a1a2e]/40 blur-[160px] pointer-events-none" />
      <div className="absolute top-[20%] right-[-15%] w-[500px] h-[500px] rounded-full bg-[#d4af37]/8 blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[20%] w-[450px] h-[450px] rounded-full bg-[#2a2a4a]/30 blur-[150px] pointer-events-none" />

      {/* Video player frame */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-5xl aspect-[16/9] rounded-3xl border border-white/10 bg-[#12131e]/60 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top bar — video controls */}
        <div className="flex items-center justify-between px-6 py-3 bg-[#0f1014]/60 backdrop-blur-md border-b border-white/5 z-20">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#d4af37]/40" />
            <span className="text-[10px] font-mono text-[#857c91] tracking-wider uppercase">CONTRITRACK • INTERACTIVE TOUR</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className="p-2 rounded-full bg-white/[0.03] border border-white/10 hover:border-white/20 text-[#b8b8b8] hover:text-white transition"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? <Pause size={12} strokeWidth={2.5} /> : <Play size={12} strokeWidth={2.5} />}
            </button>
            <button
              onClick={handlePrev}
              className="p-2 rounded-full bg-white/[0.03] border border-white/10 hover:border-white/20 text-[#b8b8b8] hover:text-white transition"
              aria-label="Previous"
            >
              <ChevronLeft size={14} strokeWidth={2} />
            </button>
            <button
              onClick={handleNext}
              className="p-2 rounded-full bg-white/[0.03] border border-white/10 hover:border-white/20 text-[#b8b8b8] hover:text-white transition"
              aria-label="Next"
            >
              <ChevronRight size={14} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Slide viewport */}
        <div className="flex-1 relative flex items-center justify-center bg-[#0b0c10]/40 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full h-full flex items-center justify-center p-8"
            >
              {currentSlide === 0 && <SlideVisual type="workspace" />}
              {currentSlide === 1 && <SlideVisual type="github" />}
              {currentSlide === 2 && <SlideVisual type="kanban" />}
              {currentSlide === 3 && <SlideVisual type="insights" />}
              {currentSlide === 4 && <SlideVisual type="report" />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom info bar — minimal text */}
        <div className="px-6 py-5 border-t border-white/5 bg-[#0f1014]/40 backdrop-blur-md z-20 flex flex-col gap-4">
          {/* Progress bar */}
          <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#d4af37] via-[#c9a227] to-[#b8b8b8]"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.1, ease: "linear" }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <motion.div
                key={`badge-${currentSlide}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] uppercase tracking-wider font-medium ${slides[currentSlide].accent} border-white/10`}
              >
                {slides[currentSlide].badge}
              </motion.div>
              <motion.h3
                key={`title-${currentSlide}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="text-xl font-light text-white tracking-tight leading-snug"
              >
                {slides[currentSlide].title}
              </motion.h3>
              <motion.p
                key={`line-${currentSlide}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="text-xs font-light text-[#857c91] leading-relaxed max-w-xs"
              >
                {slides[currentSlide].line}
              </motion.p>
            </div>

            {/* Slide dots */}
            <div className="flex items-center gap-2">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => selectSlide(idx)}
                  className={`relative h-1.5 w-8 rounded-full overflow-hidden transition-all bg-white/10 ${currentSlide === idx ? "w-[55px]" : "w-8"}`}
                  aria-label={`Slide ${idx + 1}`}
                >
                  {currentSlide === idx && (
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#d4af37] to-[#c9a227]"
                      animate={{ width: `${progress}%` }}
                    />
                  )}
                </button>
              ))}
            </div>

            <span className="text-[10px] font-mono text-[#857c91]">
              {(currentSlide + 1).toString().padStart(2, "0")} / {TOTAL_SLIDES.toString().padStart(2, "0")}
            </span>
          </div>

          <p className="text-[10px] text-[#525871]/70 font-light tracking-widest uppercase px-1">
            {isHovered ? "Autoplay paused — hovering" : "Space • play/pause · ← → · navigate"}
          </p>
        </div>

        {/* Hover hint overlay */}
        <div
          className="absolute inset-0 z-10 bg-gradient-to-t from-[#0b0c10]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        />
      </motion.div>
    </section>
  );
}

/* ================= Slide Visual Mockups ================= */

type VisualType = "workspace" | "github" | "kanban" | "insights" | "report";

function SlideVisual({ type }: { type: VisualType }) {
  return (
    <div className="w-full max-w-[420px] h-full flex flex-col items-center justify-center gap-4 relative">
      {type === "workspace" && (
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
              {[["Aanya Patel", "Lead"], ["Rohan Mehta", "Dev"], ["Kabir Singh", "Analyst"]].map(([name, role], i) => (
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
          <div className="text-[10px] text-[#d4af37]/60 font-mono tracking-widest uppercase mt-1">creating workspace…</div>
        </>
      )}
      {type === "github" && (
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
          <div className="text-[10px] text-[#b8b8b8]/60 font-mono tracking-widest uppercase mt-1">auto-syncing commits…</div>
        </>
      )}
      {type === "kanban" && (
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
                <span className="text-[8px] uppercase tracking-widest text-[#525871] font-mono">{col.title}</span>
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
          <div className="text-[10px] text-[#c9a227]/60 font-mono tracking-widest uppercase mt-1">organizing tasks…</div>
        </>
      )}
      {type === "insights" && (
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
              {[["Aanya", "#d4af37"], ["Rohan", "#c9a227"], ["Kabir", "#b8b8b8"]].map(([name, color], i) => (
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
          <div className="text-[10px] text-[#d4af37]/60 font-mono tracking-widest uppercase mt-1">measuring contributions…</div>
        </>
      )}
      {type === "report" && (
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
          <div className="text-[10px] text-[#b8b8b8]/60 font-mono tracking-widest uppercase mt-1">generating pdf report…</div>
        </>
      )}
    </div>
  );
}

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
