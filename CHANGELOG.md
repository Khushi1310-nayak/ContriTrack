# Changelog

All notable changes to the **ContriTrack** platform are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.5.0] — Current (December 2026)

### Added
- **Razorpay payments** — Team ($5 / ₹449) and Institution ($15 / ₹1,299) per workspace/semester, invoice downloads, admin payments ledger and refunds. Team price later lowered to a time-boxed launch offer — ₹199 / $2 until 30 Jan 2027 (list ₹449 / $5 struck through; checkout charges the launch price during the window, then reverts automatically).
- **Real 2FA enforcement** — session cookie withheld until the OTP challenge passes.
- **Outgoing webhook dispatcher** — `task.created`, `task.completed`, `fairness.threshold_alert` events.
- **Plan lifecycle emails** — founder signup & purchase pings, buyer confirmations, and expiry reminders (7 days, 1 day, expiry, last grace day) via daily cron.
- **Landing-page sample Sprint Report** (Jain's Fairness Index) and a public read-only demo workspace at `/demo` with dummy GitHub + Kanban data.
- **Custom domain** `contritrack.app` as the canonical site URL (metadata, sitemap, robots, emails); Launch Llama badge verified.
- **60-second launch film** and marketing assets (launch cards, 1200×630 thumbnail).
- **Contri AI assistant (v2 trusted retrieval)** — floating guide on public pages with live plan/pricing facts generated from `workspace-plans.ts` at request time, intent-based FAQ retrieval (including Hinglish/synonyms), deterministic direct answers for pricing/API/hubs/refunds/member limits, page-aware suggestions, contextual follow-ups, allowlisted internal links, full visible chat history, explicit uncertainty guardrails, streaming replies, guest/user daily limits, a monthly budget kill-switch, and hard guardrails against secrets/prompt extraction.
- **FAQ page (`/faq`)** — searchable, animated answers across 7 categories (22 questions) with FAQPage schema; linked from the footer.
- **Themed blog proxy** — RankRoo articles served at `/blog` re-skinned in ContriTrack's design (masthead, serif long-form type, scroll-reveal animations, own favicon).
- **GitHub sync pagination** — up to 1,000 newest commits and 500 PRs/issues/collaborators per sync, with retry + parallel detail fetches and real GitHub line stats only (no estimated numbers). AI quota-exhausted refreshes now return fresh rule-based insights instead of an empty result.
- **Timely meeting reminders** — 15-minute GitHub Actions cron hits `/api/cron/process-reminders`, plus opportunistic in-app sweeps on notification polling and the daily Vercel backstop.
- **Docs restructure** — Changelog moved out of the API reference into its own page at `/docs/changelog` (top-tab navigation, animated release timeline); the Docs sidebar is decluttered.
- **SEO suite** — robots.txt, sitemap.xml, OpenGraph/Twitter metadata, JSON-LD, Search Console verification.

### Changed
- Free tier raised from 1–3 to **1–4 members** (Team now starts at 5); INR equivalents shown alongside USD pricing.
- Every paid plan includes a **7-day grace period** after expiry; renewing early stacks from the current expiry — no paid days lost. Plans are never auto-charged.
- Admin areas restricted to the founder account; careers portal made private.
- Canonical URLs consolidated on `www.contritrack.app` (vercel.app redirects).

### Fixed
- Platform admin access is strictly pinned to the founder's verified email (`khushinayak127@gmail.com`); custom Firebase admin claims, `ADMIN_EMAILS` env overrides, and workspace Owner/Admin roles can never grant `/admin/*` access.
- New accounts now start with an empty workspace list (strict per-user scoping).
- Duplicate `<footer>` landmark from the sample report broke strict footer locators.
- Playwright CI pinned to `ubuntu-24.04` with browser dependencies.

---

## [1.4.0] — 2026-12-07

### Added
- Cinematic Privacy Policy and Terms of Service pages with app-accurate plan, payment, hub, and 14-day deletion-recovery details.
- Centered candidate dossier modal with prev/next navigation in the careers admin.

### Changed
- Security hardening: server-side Firebase auth enforcement, workspace isolation, hardened APIs.
- Prisma pinned to v6.19.3; CI runner pinned to ubuntu-24.04.

### Fixed
- PWA service worker switched to Network-First with automatic cache purge on deploy.
- SEO `metadataBase` configured in the root layout; legal page text clipping and contrast issues resolved.

---

## [1.3.0] — 2026-08-18

### Added
- **Developer REST API ecosystem (`/api/developer/...`)**:
  - 14 Developer REST API route files with live PostgreSQL-backed workspace operations.
  - Cryptographic `ct_live_...` Bearer token generation with SHA-256 key hashing (`hashedKey`).
  - Scoped permission validation (`read`, `write`, `read:tasks`, `write:tasks`, `read:metrics`, `admin`).
  - DB-backed token rate limiting (60 requests/minute per key).
- **Interactive REST API Playground & Docs (`/docs`)** with live queries and CSV rendering for grading exports.
- **LMS Grading & Report Exporting**: CSV streaming for Canvas/Blackboard/Excel; certified contribution certificates with signed URLs.
- **DevOps & External Integrations**: CI/CD build telemetry ingestion (GitLab CI, Jenkins, CircleCI, GitHub Actions), standup feeds with Discord/Slack webhooks, outgoing webhook subscriptions.

### Changed
- Enhanced permission checking in `validateApiKey` to match scoped prefixes and admin privileges.

---

## [1.2.0] — 2026-08-15

### Added
- **Academic Hubs Observatory (`/hubs`, `/hubs/[slug]`)**: university directory with 5 certified hubs (Senior Capstone, Open-Source Innovation, AI Research Labs, Hackathon Sprints, Faculty Oversight), workspace linking modal, and cross-team milestone leaderboards.
- **Admin Governance & Account Erasure (`/admin/users`)**: account/workspace cascade data deletion, synchronized Firebase Auth deletion by UID and email.
- **Recruitment Center & ATS Portal (`/careers`, `/admin/careers`)**: public applications with resume uploads, private admin review and stage transitions.
- **In-App Notification Center**: 10-second polling inbox with unread counters, threaded replies, Nodemailer SMTP invites and 2FA OTP.
- **Settings Vault & Account Backups**: encrypted JSON snapshot generator, one-click download, 14-day deletion recovery window followed by daily purge.

---

## [1.1.0] — 2026-07-16

### Added
- **OpenRouter AI Engine Integration**: LLM-based collaboration coaching, burnout pattern detection, and workload balancing recommendations.
- Open-source developer guidelines (`CONTRIBUTING.md`) and high-level architecture documentation (`ARCHITECTURE.md`).
- Issue and Pull Request templates for standardizing contributions.

### Changed
- Upgraded dashboard UI to consume dynamic JSON recommendations and automated workload balancing algorithms.

---

## [1.0.0] — 2026-07-10

### Added
- Initial production release of **ContriTrack**.
- GitHub OAuth integration for repository telemetry and commit monitoring.
- Supabase PostgreSQL schema with Prisma ORM for Workspaces, Tasks, and Metrics.
- Firebase Authentication supporting Google, GitHub, and Email/Password logins.
- Playwright end-to-end testing suite.
