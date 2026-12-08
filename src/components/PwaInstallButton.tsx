"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaInstallButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const handleInstallAvailable = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };

    const handleInstalled = () => setInstallPrompt(null);

    window.addEventListener("beforeinstallprompt", handleInstallAvailable);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallAvailable);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (!installPrompt) return null;

  const handleInstall = async () => {
    const prompt = installPrompt;
    await prompt.prompt();
    await prompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="px-6 py-3.5 rounded-full text-xs font-medium text-white bg-white/[0.02] hover:bg-white/[0.05] border border-white/10 hover:border-[#F2C1A3]/40 transition flex items-center gap-2 backdrop-blur-md cursor-pointer"
    >
      <Download size={14} aria-hidden="true" />
      Install ContriTrack
    </button>
  );
}