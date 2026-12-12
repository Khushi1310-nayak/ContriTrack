"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles } from "lucide-react";
import { DEMO_SLIDES, TOTAL_SLIDES, SLIDE_DURATION_MS } from "./DemoSlideContent";
import { DemoSlideVisual } from "./DemoSlideVisual";
import { DemoControls } from "./DemoControls";

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DemoModal({ isOpen, onClose }: DemoModalProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Prevent scroll behind when modal is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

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
    const step = (interval / SLIDE_DURATION_MS) * 100;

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

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, handleNext]);

  const slide = DEMO_SLIDES[currentSlide];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-[#12131e]/85 backdrop-blur-2xl flex justify-center items-start md:items-center p-4 md:p-8 select-none">
        {/* Ambient cinematic background glows */}
        <div className="absolute top-[10%] left-[20%] w-[350px] h-[350px] rounded-full bg-[#CD9FA0]/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[20%] right-[10%] w-[450px] h-[450px] rounded-full bg-[#F2C1A3]/5 blur-[140px] pointer-events-none" />

        {/* Snowflake particle layers */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
          {[
            { left: "left-[12%]", delay: 0, duration: 12, x: [0, 15, 0] },
            { left: "left-[28%]", delay: 1.5, duration: 18, x: [0, -25, 0] },
            { left: "left-[45%]", delay: 3, duration: 14, x: [0, 20, 0] },
            { left: "left-[62%]", delay: 4.5, duration: 22, x: [0, -15, 0] },
            { left: "left-[78%]", delay: 6, duration: 11, x: [0, 30, 0] },
            { left: "left-[90%]", delay: 7.5, duration: 16, x: [0, -10, 0] },
            { left: "left-[5%]", delay: 9, duration: 20, x: [0, 25, 0] },
            { left: "left-[53%]", delay: 10.5, duration: 15, x: [0, -20, 0] },
          ].map((particle, i) => (
            <motion.div
              key={i}
              className={`absolute w-1 h-1 rounded-full bg-white -top-2 ${particle.left}`}
              animate={{ top: "105%", x: particle.x }}
              transition={{
                duration: particle.duration,
                repeat: Infinity,
                ease: "linear",
                delay: particle.delay,
              }}
            />
          ))}
        </div>

        {/* Modal outer */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-5xl my-auto glass-card rounded-3xl p-5 md:p-8 border border-white/10 bg-[#12131e]/90 shadow-[0_0_80px_rgba(242,193,163,0.08)] overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-white/[0.02] border border-white/5 hover:border-white/15 text-[#857C91] hover:text-white transition duration-300 shadow-inner group"
            aria-label="Close modal"
          >
            <X size={16} className="group-hover:rotate-90 transition duration-300" />
          </button>

          {/* Slideshow grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center min-h-[460px]">
            {/* Left panel: typography */}
            <div className="md:col-span-5 flex flex-col gap-6 text-left relative z-10">
              <div className="flex flex-col gap-3">
                <motion.div
                  key={`badge-${currentSlide}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`self-start px-3 py-0.5 rounded-full border text-[9px] uppercase tracking-widest font-semibold ${slide.badgeColor}`}
                >
                  {slide.badge}
                </motion.div>

                <div className="overflow-hidden min-h-[64px] flex items-end">
                  <AnimatePresence mode="wait">
                    <motion.h2
                      key={`title-${currentSlide}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className="text-2xl md:text-3xl font-light text-white font-serif tracking-tight leading-[1.2]"
                    >
                      {slide.title.split(" ").map((word, wIdx) => {
                        const isItalic =
                          word.toLowerCase() === "workspace" ||
                          word.toLowerCase() === "instantly" ||
                          word.toLowerCase() === "tasks" ||
                          word.toLowerCase() === "contributions" ||
                          word.toLowerCase() === "decisions" ||
                          word.toLowerCase() === "reports";
                        return (
                          <React.Fragment key={wIdx}>
                            {isItalic ? (
                              <span className="text-[#F2C1A3] italic">{word}</span>
                            ) : (
                              <span>{word}</span>
                            )}{" "}
                          </React.Fragment>
                        );
                      })}
                    </motion.h2>
                  </AnimatePresence>
                </div>
              </div>

              <div className="min-h-[140px] flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`desc-${currentSlide}`}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-col gap-3"
                  >
                    <span className="text-[#F8CCAA] text-xs font-medium tracking-wide">
                      {slide.subtitle}
                    </span>
                    <p className="text-[#857C91] text-xs leading-relaxed font-light">
                      {slide.desc}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleNext}
                  className="self-start mt-4 px-5 py-2.5 rounded-full bg-white/[0.02] border border-white/10 hover:border-white/20 text-[#F2C1A3] hover:text-white text-[11px] font-medium tracking-wide transition duration-300 flex items-center gap-2"
                >
                  <Sparkles size={11} className="text-[#F2C1A3]" />
                  {slide.buttonText}
                </motion.button>
              </div>
            </div>

            {/* Right panel: visual mockup */}
            <div
              className="md:col-span-7 relative flex items-center justify-center cursor-pointer group/screen"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              onClick={handleNext}
            >
              <div className="relative aspect-[16/10] w-full rounded-2xl border border-white/10 bg-[#12131e]/90 shadow-2xl overflow-hidden flex flex-col z-10 transition duration-300 group-hover/screen:border-white/15">
                {/* Browser top header */}
                <div className="px-4 py-3 bg-white/[0.02] border-b border-white/5 flex items-center justify-between text-[10px] text-[#857C91] font-mono">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500/20 group-hover/screen:bg-red-500/40 transition"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 group-hover/screen:bg-yellow-500/40 transition"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500/20 group-hover/screen:bg-green-500/40 transition"></span>
                  </div>
                  <div className="px-3 py-0.5 rounded bg-white/[0.02] border border-white/5 text-[9px] text-[#857C91]/65 max-w-[200px] truncate">
                    contritrack.com/workspace/cs101-team-4
                  </div>
                  <div className="w-10"></div>
                </div>

                <div className="flex-1 p-5 md:p-6 flex flex-col justify-center relative overflow-hidden bg-gradient-to-b from-white/[0.01] to-transparent">
                  <motion.div
                    key={`visual-${currentSlide}`}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    onDragEnd={(e: any, info: { offset: { x: number } }) => {
                      if (info.offset.x < -50) handleNext();
                      else if (info.offset.x > 50) handlePrev();
                    }}
                    className="w-full h-full flex items-center justify-center active:cursor-grabbing"
                  >
                    <DemoSlideVisual type={currentSlide === 0 ? "workspace" : currentSlide === 1 ? "github" : currentSlide === 2 ? "kanban" : currentSlide === 3 ? "insights" : "report"} />
                  </motion.div>
                </div>

                {/* Decorative reflection overlay */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/[0.01] to-white/[0.05] pointer-events-none z-20" />
              </div>
            </div>
          </div>

          {/* Bottom controls */}
          <DemoControls
            currentSlide={currentSlide}
            totalSlides={TOTAL_SLIDES}
            progress={progress}
            isPlaying={isPlaying}
            isHovered={isHovered}
            onPlayToggle={() => setIsPlaying((p) => !p)}
            onPrev={handlePrev}
            onNext={handleNext}
            onSelectSlide={selectSlide}
          />
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
