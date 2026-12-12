"use client";

import { useEffect, useCallback } from "react";
import * as Sentry from "@sentry/nextjs";

/**
 * Client-side global error listener.
 *
 * Captures unhandled promise rejections and uncaught JavaScript exceptions to
 * Sentry so they are visible in issue tracking instead of failing silently.
 * Mount once in the root layout.
 */
export function ErrorListener() {
  const handleUnhandledRejection = useCallback(
    (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const error =
        reason instanceof Error
          ? reason
          : new Error(String(reason ?? "Unhandled promise rejection"));

      Sentry.captureException(error, {
        tags: { source: "unhandledrejection" },
        contexts: {
          rejection: {
            reason: String(reason),
          },
        },
        // Prevent the default browser handling where useful; we report to Sentry instead.
        // Keep the event from being marked as handled so console still shows it in dev.
      });
    },
    []
  );

  const handleUncaughtError = useCallback(
    (event: ErrorEvent) => {
      const error = event.error ?? new Error(event.message || "Uncaught error");
      Sentry.captureException(error, {
        tags: { source: "uncaughtexception" },
        contexts: {
          errorEvent: {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
          },
        },
      });
    },
    []
  );

  useEffect(() => {
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleUncaughtError);

    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      window.removeEventListener("error", handleUncaughtError);
    };
  }, [handleUnhandledRejection, handleUncaughtError]);

  return null;
}
