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
  // NOTE: /blog is handled by app/blog route handlers (src/lib/blog-proxy.ts),
  // which fetch the RankRoo-hosted articles server-side and re-skin them in
  // the ContriTrack theme — no rewrites needed here.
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

