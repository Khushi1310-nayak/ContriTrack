"use client";

import React from "react";
import { motion } from "framer-motion";
import { X, Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";

interface DemoControlsProps {
  currentSlide: number;
  totalSlides: number;
  progress: number;
  isPlaying: boolean;
  isHovered: boolean;
  onPlayToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelectSlide: (idx: number) => void;
}

export function DemoControls({
  currentSlide,
  totalSlides,
  progress,
  isPlaying,
  isHovered,
  onPlayToggle,
  onPrev,
  onNext,
  onSelectSlide,
}: DemoControlsProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mt-6 pt-5 border-t border-white/5">
      {/* Play/Pause + Prev/Next */}
      <div className="flex items-center gap-3">
        <button
          onClick={onPlayToggle}
          className="p-2 rounded-full bg-white/[0.01] border border-white/5 hover:border-white/10 hover:bg-white/[0.02] text-[#857C91] hover:text-white transition duration-300"
          aria-label={isPlaying ? "Pause autoplay" : "Play autoplay"}
        >
          {isPlaying ? <Pause size={12} /> : <Play size={12} />}
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={onPrev}
            className="p-2 rounded-full bg-white/[0.01] border border-white/5 hover:border-white/15 hover:bg-white/[0.02] text-[#857C91] hover:text-white transition duration-300 hover:scale-105"
            aria-label="Previous slide"
          >
            <ChevronLeft size={14} />
          </button>

          <span className="text-[10px] font-mono text-[#857C91]">
            {(currentSlide + 1).toString().padStart(2, "0")} / {totalSlides.toString().padStart(2, "0")}
          </span>

          <button
            onClick={onNext}
            className="p-2 rounded-full bg-white/[0.01] border border-white/5 hover:border-white/15 hover:bg-white/[0.02] text-[#857C91] hover:text-white transition duration-300 hover:scale-105"
            aria-label="Next slide"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Slide progress dots */}
      <div className="flex items-center gap-2.5">
        {Array.from({ length: totalSlides }).map((_, idx) => {
          const isActive = currentSlide === idx;
          return (
            <button
              key={idx}
              onClick={() => onSelectSlide(idx)}
              className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-300 text-left bg-white/10 ${
                isActive ? "w-[45px]" : "w-[8px]"
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            >
              {isActive && (
                <motion.div
                  className="h-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] rounded-full"
                  animate={{ width: `${progress}%` }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Autoplay hint */}
      <div className="text-[9px] text-[#857C91]/65 font-light tracking-wide min-h-[14px]">
        {isHovered && isPlaying ? (
          <span className="text-[#F2C1A3] italic">Autoplay paused (hovering visual)</span>
        ) : (
          <span>Space • play/pause · ← → · navigate</span>
        )}
      </div>
    </div>
  );
}
