"use client";

import * as Sentry from "@sentry/nextjs";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  // Report the root layout error to Sentry so it is visible in issue tracking.
  Sentry.captureException(error, {
    tags: { boundary: "global-error" },
    contexts: {
      component: { name: "RootLayout", boundary: "global-error.tsx" },
    },
  });

  return (
    <html lang="en">
      <body className="min-h-full flex flex-col font-sans bg-[#1b1c2b] text-white">
        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
          <h2 className="text-xl font-semibold text-red-400 mb-2">
            Something went wrong
          </h2>
          <p className="text-[#857C91] mb-6 max-w-md">
            ContriTrack encountered an unexpected error. The page will attempt
            to recover automatically.
          </p>
          <button
            onClick={() => {
              reset();
            }}
            className="px-4 py-2 bg-[#F2C1A3] text-[#1b1c2b] font-semibold rounded hover:bg-[#f7d3ad] transition"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
