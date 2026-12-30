"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

/**
 * "Install ContriTrack" hero button.
 *
 * Always visible (unless already installed as a PWA). When Chrome offers
 * the native install prompt we trigger it; otherwise (iOS, already
 * prompted scenario, criteria not yet met) we show short manual steps
 * instead of silently disappearing — the old version rendered nothing
 * until `beforeinstallprompt` fired, which made it look "removed".
 */
export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<InstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);
    if (standalone) return;

    const handleInstallAvailable = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as InstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowHelp(false);
    };

    window.addEventListener("beforeinstallprompt", handleInstallAvailable);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallAvailable);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (isStandalone) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      const prompt = deferredPrompt;
      await prompt.prompt();
      await prompt.userChoice.catch(() => undefined);
      setDeferredPrompt(null);
      setShowHelp(false);
      return;
    }
    setShowHelp((v) => !v);
  };

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={handleInstall}
        className="px-6 py-3.5 rounded-full text-xs font-medium text-[#f3f4f6] bg-white/[0.02] hover:bg-white/[0.05] border border-white/10 hover:border-[#F2C1A3]/40 transition flex items-center gap-2 backdrop-blur-md cursor-pointer"
        aria-expanded={showHelp}
      >
        <Download size={14} aria-hidden="true" className="text-[#F8CCAA]" />
        Install ContriTrack
      </button>

      <AnimatePresence>
        {showHelp && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="absolute left-0 top-[calc(100%+10px)] z-30 w-72 rounded-2xl border border-white/10 bg-[#171825]/97 backdrop-blur-md p-4 shadow-2xl text-left"
          >
            <button
              onClick={() => setShowHelp(false)}
              aria-label="Close install help"
              className="absolute top-2.5 right-2.5 text-[#857C91] hover:text-white transition cursor-pointer"
            >
              <X size={14} />
            </button>
            <p className="text-xs font-medium text-white mb-2">Install ContriTrack as an app</p>
            <ul className="flex flex-col gap-1.5 text-[11px] font-light leading-relaxed text-[#a79fb5]">
              <li><strong className="text-white font-medium">Chrome / Edge (desktop & Android):</strong> menu (⋮) → &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.</li>
              <li><strong className="text-white font-medium">iPhone (Safari):</strong> Share → &ldquo;Add to Home Screen&rdquo;.</li>
              <li><strong className="text-white font-medium">Already installed?</strong> Open ContriTrack from your apps or home screen — the button hides itself there.</li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}
