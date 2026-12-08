"use client";

import { useEffect } from "react";

let registrationTask: Promise<ServiceWorkerRegistration> | null = null;

function registerServiceWorker() {
  if (!registrationTask) {
    registrationTask = navigator.serviceWorker.register("/sw.js", {
      scope: "/",
      updateViaCache: "none",
    }).catch((error: unknown) => {
      registrationTask = null;
      throw error;
    });
  }

  return registrationTask;
}

export function PwaRegistry() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    let active = true;
    let registration: ServiceWorkerRegistration | undefined;

    void registerServiceWorker()
      .then((result) => {
        if (!active) return;
        registration = result;
        registration.addEventListener("updatefound", handleUpdateFound);
      })
      .catch((error: unknown) => {
        console.error("PWA Service Worker registration failed:", error);
      });

    return () => {
      active = false;
      registration?.removeEventListener("updatefound", handleUpdateFound);
    };

    function handleUpdateFound() {
      const newWorker = registration?.installing;
      if (!newWorker) return;

      const handleStateChange = () => {
        if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
          newWorker.removeEventListener("statechange", handleStateChange);
          console.info("[ContriTrack] New deployment detected. Updated to latest version.");
        }
      };
      newWorker?.addEventListener("statechange", handleStateChange);
    }
  }, []);

  return null;
}
