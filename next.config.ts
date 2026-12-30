import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  reactStrictMode: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion", "@heroicons/react", "recharts"],
  },
  // Launch Llama article hosting: serve the ContriTrack articles (written by
  // Launch Llama / RankRoo) under our own domain at /blog and /blog/*.
  async rewrites() {
    return [
      { source: "/blog", destination: "https://rankroo.app/hb/contritrack-ba9q" },
      { source: "/blog/:path*", destination: "https://rankroo.app/hb/contritrack-ba9q/:path*" },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "contritrack-ev",
  project: "javascript-nextjs",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: "/monitoring",
  
  // Updated configuration for the latest Sentry SDK
  sourcemaps: {
    disable: false,
    deleteSourcemapsAfterUpload: true,
  },
  
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
    automaticVercelMonitors: true,
    reactComponentAnnotation: { enabled: true },
  },
});

