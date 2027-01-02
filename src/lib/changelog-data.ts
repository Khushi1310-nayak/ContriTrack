// lib/changelog-data.ts
// Release history rendered by /docs/changelog. Keep in sync with CHANGELOG.md.

export const CHANGELOG_VERSIONS = [
  {
    version: "1.5.0",
    date: "Current — December 2026",
    current: true,
    added: [
      "Razorpay payments: Team ($5 / ₹449) and Institution ($15 / ₹1,299) per workspace/semester, invoice downloads, and an admin payments ledger with refunds.",
      "Team launch pricing (until 30 Jan 2027): ₹199 / $2 per semester (list ₹449 / $5 shown struck-through) — checkout charges the launch price server-side during the window, then reverts to list automatically; founder-only ₹1 live test purchases remain admin-gated.",
      "Docs restructure: Changelog moved out of the API reference into its own page at /docs/changelog (top-tab navigation, animated release timeline), sidebar decluttered.",
      "Real 2FA enforcement — the session cookie is withheld until the OTP challenge passes.",
      "Outgoing webhook dispatcher for task.created, task.completed, and fairness.threshold_alert events (plus workspace-scoped HTTPS subscriptions).",
      "Plan lifecycle emails: founder signup & purchase pings, buyer confirmations, and expiry reminders (7 days, 1 day, expiry, last grace day) via a daily cron.",
      "Landing-page sample Sprint Report (Jain's Fairness Index) and a public read-only demo workspace at /demo with dummy GitHub + Kanban data.",
      "Custom domain canonicalized to www.contritrack.app (metadata, sitemap, robots, emails); dynamic sitemap includes hubs and newly published blog articles; Launch Llama badge verified.",
      "60-second launch film and marketing launch cards/thumbnail.",
      "Contri AI assistant (v2 trusted retrieval) — floating guide on public pages with live plan/pricing facts from workspace-plans.ts, intent-based FAQ retrieval (incl. Hinglish/synonyms), deterministic direct answers for pricing/API/hubs/refunds/member limits, page-aware suggestions, contextual follow-ups, allowlisted internal links, full visible chat history, explicit uncertainty guardrails, synthetic streaming, daily limits (guests 20/IP, signed-in 100, admins 500), a 20k/month global limit, and hard guardrails against secrets and prompt extraction.",
      "FAQ page (/faq) — searchable animated answers across 7 categories (22 questions) with FAQPage schema, linked from the footer.",
      "Themed blog proxy — RankRoo articles at /blog re-skinned in ContriTrack's design (masthead, serif long-form type, scroll-reveal animations, own favicon). SEO: per-page canonicals, dynamic sitemap, Fairness Calculator, and For Professors pages.",
      "GitHub sync pagination (up to 1,000 newest commits, 500 PRs/issues/collaborators per run) with retry + parallel detail fetches and real line stats only — no estimated numbers.",
      "Meeting reminders now fire on time in production: 15-minute GitHub Actions cron + opportunistic in-app sweeps, daily Vercel backstop. AI quota-exhausted refreshes return fresh rule-based insights instead of an empty result.",
    ],
    changed: [
      "Free tier raised from 1–3 to 1–4 members (most Indian college teams are four); Team tier now starts at 5 members.",
      "INR equivalents shown alongside USD pricing.",
      "Every paid plan includes a 7-day grace period after expiry; renewing early stacks from the current expiry — no paid days lost.",
      "Admin areas restricted to the founder account; careers portal made private.",
    ],
    fixed: [
      "Platform admin access strictly pinned to the founder's verified email (khushinayak127@gmail.com); custom admin claims, ADMIN_EMAILS overrides, and workspace Owner/Admin roles cannot grant /admin/* access.",
      "New accounts now start with an empty workspace list (strict per-user scoping).",
      "Duplicate <footer> landmark from the sample report broke strict footer locators; colophon is now a div.",
      "Playwright CI pinned to ubuntu-24.04 with browser dependencies for reliable runs.",
    ],
  },
  {
    version: "1.4.0",
    date: "7 December 2026",
    added: [
      "Cinematic Privacy Policy and Terms of Service pages with app-accurate plan, payment, hub, and 14-day deletion-recovery details.",
      "Centered candidate dossier modal with prev/next navigation in the careers admin.",
    ],
    changed: [
      "Security hardening: server-side Firebase auth enforcement, workspace isolation, and hardened API routes.",
      "Prisma pinned to v6.19.3; CI runner pinned to ubuntu-24.04.",
    ],
    fixed: [
      "PWA service worker switched to Network-First with automatic cache purge on deploy.",
      "SEO metadataBase configured in the root layout; legal page text clipping and contrast issues resolved.",
    ],
  },
  {
    version: "1.3.0",
    date: "18 August 2026",
    added: [
      "Developer REST API ecosystem (14 route files/18 methods) with ct_live_ bearer keys (SHA-256 hashed), scoped permissions, workspace binding, and DB-backed 60 req/min rate limiting.",
      "Interactive API playground in /docs with CSV rendering for grading exports.",
      "LMS grading exports — CSV ledgers and certified, signed PDF contribution certificates.",
      "CI/CD build-event ingestion, standups feed, and outgoing webhook subscriptions.",
    ],
    changed: ["validateApiKey permission checks aligned to scoped prefixes and admin privileges."],
    fixed: [],
  },
  {
    version: "1.2.0",
    date: "15 August 2026",
    added: [
      "Academic Hubs Observatory (/hubs) with five approved Institution hub categories, project linking, and scoped faculty/mentor reports.",
      "Admin governance: atomic cascade user erasure across account/workspace tables, synchronized with Firebase Auth deletion.",
      "Recruitment Center & ATS portal (/careers, /admin/careers) with resume uploads and stage transitions.",
      "Notification Center with 10-second polling, threaded replies, and SMTP email for invites and 2FA OTP.",
      "Settings vault: encrypted snapshot backups and a 14-day account-recovery window followed by daily purge.",
    ],
    changed: [],
    fixed: [],
  },
  {
    version: "1.1.0",
    date: "16 July 2026",
    added: [
      "OpenRouter AI engine: LLM collaboration coaching, burnout detection, and workload-balancing recommendations.",
      "Contributor guidelines, architecture documentation, and GitHub issue/PR templates.",
    ],
    changed: ["Dashboard upgraded to consume dynamic AI recommendations and workload-balancing output."],
    fixed: [],
  },
  {
    version: "1.0.0",
    date: "10 July 2026",
    added: [
      "Initial production release of ContriTrack.",
      "GitHub OAuth integration for repository telemetry and commit monitoring.",
      "Supabase PostgreSQL schema via Prisma ORM — Workspaces, Tasks, and Metrics.",
      "Firebase Authentication: Google, GitHub, and Email/Password sign-in.",
      "Playwright end-to-end test suite.",
    ],
    changed: [],
    fixed: [],
  },
];
