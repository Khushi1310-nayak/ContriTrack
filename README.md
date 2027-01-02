<div align="center">

<img src="public/brand/icon-tile.png" alt="ContriTrack logo" width="160" />

# ContriTrack

### AI-Powered Academic Collaboration & Telemetry Platform

*A full-stack platform for students, developers, engineering teams, and university capstones to manage workspaces, track deliverables, analyze contribution fairness, and harness AI-powered collaboration insights.*

<br/>

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![OpenRouter](https://img.shields.io/badge/OpenRouter-AI_API-blue?style=for-the-badge)](https://openrouter.ai/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth-orange?style=for-the-badge&logo=firebase)](https://firebase.google.com/)
[![Status](https://img.shields.io/badge/Project-Active_&_Verified-success?style=for-the-badge)](https://github.com/Khushi1310-nayak/ContriTrack)

</div>

---

## Overview

Collaboration in student project teams frequently faces uneven workload distribution, lack of visibility into individual contributions, and subjective grading. Traditional task managers track what is *planned* — ContriTrack quantifies who actually *built it*.

ContriTrack combines multi-tenant workspace management, synced GitHub commit telemetry, task sprints, member presence, OpenRouter-powered AI insights, and mathematical fairness scoring (**Jain's Fairness Index**) into one accountable productivity ecosystem.

---

## Core Features

| Feature | What it does |
| --- | --- |
| **Multi-tenant workspaces** | Workspace creation, role assignments (Owner, Admin, Contributor, Viewer), 5-minute rolling invite codes |
| **Telemetry & fairness index** | Commit shares, lines changed, deliverable velocity, and Jain's Fairness Index scoring (syncs paginate up to 1,000 newest commits and 500 PRs/issues/collaborators per run, with real GitHub line stats only) |
| **AI collaboration intelligence** | OpenRouter-powered sprint analysis, burnout signals, stress monitoring, sprint wrap-ups |
| **Academic Hubs Observatory** (`/hubs`) | Five university hub categories with milestone progress and cross-project leaderboards |
| **Developer REST API & Sandbox** (`/docs`) | `ct_live_...` Bearer tokens (SHA-256 hashed), scoped permissions, rate limiting, in-browser playground |
| **Kanban sprint board** | Deliverable lifecycle (`backlog`, `todo`, `in_progress`, `completed`), assignees, activity timelines, `@mentions` |
| **Notifications, push & email** | In-app inbox with polling, unread badges, threaded replies, Service Worker push, Nodemailer SMTP alerts; meeting reminders fire via a 15-min GitHub Actions cron + in-app sweeps (daily cron backstop) |
| **Meetings tracker** | Meeting scheduling, attendance auditing, action-item coordination |
| **Recruitment portal & ATS** | Owner-private careers portal (`/careers`), resume storage, admin candidate pipeline (`/admin/careers`) |
| **Admin governance** | Server-authenticated admin console (`/admin/users`) with forensic cascade deletion and Firebase sync |
| **Settings vault & GDPR backups** | AES-256-GCM encrypted workspace snapshots, one-click download, `/verify/:id` certificates, recovery grace periods |
| **Contri AI guide & FAQ** (`/faq`) | Friendly floating assistant on public pages: dynamically generated live plan/pricing facts, intent-based FAQ retrieval, high-confidence direct answers without model spend, page-aware guidance/suggestions, safe internal links, full visible chat history, daily limits, and hard guardrails against secrets/internal data; plus a searchable FAQ page (22 questions, FAQPage schema) |

---

## System Architecture

```mermaid
graph TD
    Client["Client Browser (Next.js 16 App Router)"]

    subgraph AppServer ["Next.js 16 Full-Stack Application"]
        ServerActions["Server Actions (/app/actions)"]
        RestAPI["Developer REST API (/api/developer/...)"]
        CronWorkers["Background Sync & Crons (/api/cron/...)"]
    end

    subgraph DatabaseLayer ["Database & Storage"]
        Prisma["Prisma ORM Layer"]
        Postgres["PostgreSQL Database (Supabase)"]
    end

    subgraph ExternalServices ["Integrated Cloud Ecosystem"]
        OpenRouter["OpenRouter AI Engine"]
        GitHub["GitHub REST API (Octokit)"]
        FirebaseAuth["Firebase Auth & Admin SDK"]
        SMTP["Nodemailer SMTP Mailer"]
        Sentry["Sentry Error Monitoring"]
    end

    Client -- "React Server Components / __session JWT" --> AppServer
    Client -- "Bearer Auth (ct_live_...)" --> RestAPI
    Client -- "Auth State & ID Token" --> FirebaseAuth

    AppServer -- "Data Mutations & Queries" --> Prisma
    Prisma <-->|"Connection Pool"| Postgres

    ServerActions -- "AI Prompts & Telemetry" --> OpenRouter
    CronWorkers -- "Commit Sync" --> GitHub
    ServerActions -- "Alerts & Invites" --> SMTP
    AppServer -- "Exception Telemetry" --> Sentry
```

---

## Tech Stack

| Category | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Server Components & Server Actions) |
| **Language** | TypeScript (Strict Mode) |
| **Styling & UI** | Tailwind CSS, Framer Motion, Lucide Icons |
| **Database & ORM** | PostgreSQL (Supabase), Prisma ORM |
| **Authentication** | Firebase Authentication & Firebase Admin SDK |
| **AI Systems** | OpenRouter API |
| **Email & Alerts** | Nodemailer (SMTP) |
| **Developer API** | Next.js REST Route Handlers, SHA-256 key hashing, DB-backed rate limiting |
| **Monitoring & Telemetry** | Sentry, Playwright |
| **Deployment** | Vercel |

---

## Developer REST API

All endpoints require `Authorization: Bearer ct_live_...`. Keys can be created with or without a workspace; endpoints marked *workspace* require an active workspace binding.

| Endpoint | Method | Workspace | Description |
| :--- | :---: | :---: | :--- |
| `/api/developer/workspaces` | `GET` | Required | Workspace details, member roles, fairness index |
| `/api/developer/tasks` | `GET` / `POST` | Required | Query active Kanban tasks or create deliverables |
| `/api/developer/analytics` | `GET` | Required | Commit velocity, lines changed, collaboration scores |
| `/api/developer/meetings` | `GET` / `POST` | Required | Fetch scheduled syncs or register meetings |
| `/api/developer/reports/export-csv` | `GET` | Required | CSV grading export for Canvas / Blackboard / Excel |
| `/api/developer/members/presence` | `GET` | Required | Active tasks and member presence |
| `/api/developer/standups` | `GET` / `POST` | Required | Standup feed or submit updates from Slack/Discord |
| `/api/developer/hubs` | `GET` | Optional | List all academic hubs and cross-project stats |
| `/api/developer/hubs/:slug` | `GET` | Optional | Specific hub details and linked projects |
| `/api/developer/ai/insights` | `GET` | Optional | AI workload analysis and burnout signals |
| `/api/developer/ai/sprint-summary` | `POST` | Optional | On-demand AI sprint wrap-up |
| `/api/developer/reports/generate-pdf` | `POST` | Optional | Certified contribution PDF certificate |
| `/api/developer/ci/build-event` | `POST` | Optional | Ingest builds from GitLab CI / Jenkins / CircleCI |
| `/api/developer/webhooks` | `GET` / `POST` | Optional | List event streams or register subscriptions |

Rate limit: **60 requests per minute per key**. Tokens are hashed with SHA-256 before storage.

---

## Plans & Institution Beta

> **Live checkout:** Team and Institution plans support owner-only Razorpay checkout. Paid plans are billed once per workspace/semester; no monthly charge or auto-renewal.

| Plan | Members / workspace | AI generations / semester | Analytics history | Beta price |
| --- | ---: | ---: | ---: | ---: |
| Free | 1–4 | 5 | 30 days | $0 |
| Team | 5–6 | 30 | 180 days | $2 / ₹199 launch until 30 Jan 2027 (then $5 / ₹449) / workspace / semester |
| Institution | Up to 100 | 100 | 365 days | $15 (₹1,299) / workspace / semester |

| Plan | Includes |
| --- | --- |
| Free | Tasks, collaboration, basic GitHub sync, contribution metrics. Privacy, export, and account deletion on every plan. |
| Team | Longer analytics history, reports, developer API keys, webhooks |
| Institution | Verified academic hubs, faculty roles, scoped reports, roster sync, hub audit events |

**Safeguards**

- Only the workspace owner can pay. Razorpay creates a server-priced INR order, activates the entitlement idempotently for six months, and sends payment confirmation. Early renewal stacks from the current expiry.
- `src/lib/workspace-plans.ts` defines limits; the server enforces member, API/webhook, AI, and analytics-history limits.
- AI generations count toward the allowance only on success; provider failures do not. Free models reserve no dollar spend.
- Monthly platform cap defaults to USD 5 (`OPENROUTER_MONTHLY_BUDGET_USD`).

**Institution hubs**

Approved Institution workspaces provision real category hubs: capstone, open source, AI research, hackathon, and faculty oversight. Hub administrators manage student, faculty, mentor, and administrator roles; roster sync reads linked workspace memberships and changes are audited. SSO and bulk CSV/SCIM imports are not available.

**Schema & versions**

`prisma/schema.prisma` is the source of truth; use `npx prisma db push` to synchronize. Lockfile versions: Next.js 16.2.6, React 19.2.4, Prisma 6.19.3.

---

## Testing

Playwright end-to-end tests run on Chromium and Firefox via GitHub Actions (`.github/workflows/playwright.yml`).

```bash
npx playwright install chromium firefox   # one-time browser install
npx playwright test                       # run all tests
PLAYWRIGHT_BASE_URL=http://localhost:3000 npx playwright test   # against local dev server
```

| Area | Coverage |
| --- | --- |
| Authentication | `/auth` renders, no crashes, signup mode accessible |
| Console errors | Zero page errors on `/` and `/auth` (benign ServiceWorker noise filtered) |
| API health | Homepage, auth, manifest, favicon return 200; no 404s on main routes |
| Homepage | Hero content, CTA buttons, trust badges, footer |
| Dashboard | Route responds without server error, body renders |
| Performance | Homepage, auth, dashboard load within 5 seconds |
| Responsive | Mobile (375×812), Tablet (768×1024), Desktop (1440×900) |
| SEO | Meta description, OG tags, single `<h1>`, manifest link |

---

## Screenshots

| View | Preview |
| --- | --- |
| Overview dashboard | ![Overview Dashboard](https://github.com/user-attachments/assets/a379be3d-13cf-4934-8983-5eceb066a2ea) |
| Analytics dashboard | ![Analytics Dashboard](https://github.com/user-attachments/assets/36eb3b2d-91a9-423b-b688-fa74ef92ef95) |
| AI insights | ![AI Insights](https://github.com/user-attachments/assets/1d1b8eba-49e1-4297-a3a7-40e9457ddbfe) |
| Teams management | ![Teams Management](https://github.com/user-attachments/assets/bd76693a-a9e7-438b-8caa-fc77a839a205) |
| Meetings workspace | ![Meetings Workspace](https://github.com/user-attachments/assets/15a7e3ae-e8bf-4cbb-99b9-66c8c1827ba1) |
| Settings & security | ![Settings and Security](https://github.com/user-attachments/assets/128c1408-f397-42d8-9068-2809f5bfc30f) |
| GitHub telemetry | ![GitHub Telemetry](https://github.com/user-attachments/assets/058d5b50-2da8-43da-8439-cc888471568e) |

---

## Getting Started

### 1. Clone

```bash
git clone https://github.com/Khushi1310-nayak/ContriTrack.git
cd ContriTrack
```

### 2. Install

```bash
npm install
```

### 3. Environment

Create `.env.local` (or `.env`) in the project root. See `.env.example` for the full list.

```env
# DATABASE (SUPABASE POSTGRESQL & PRISMA)
DATABASE_URL=
DIRECT_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# FIREBASE AUTHENTICATION & ADMIN SDK
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

# GITHUB OAUTH & WEBHOOKS
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_WEBHOOK_SECRET=

# RAZORPAY PAYMENTS
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# ADMIN ACCESS (COMMA-SEPARATED VERIFIED EMAILS)
ADMIN_EMAILS=

# AI SYSTEMS (OPENROUTER)
OPENROUTER_API_KEY=

# SITE & APP CONFIGURATION
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# SMTP / EMAIL (NODEMAILER)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
FEEDBACK_INBOX=

# SENTRY MONITORING
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_AUTH_TOKEN=
SENTRY_ORG=
SENTRY_PROJECT=

# WEB PUSH NOTIFICATIONS (VAPID)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:your-email@example.com

# SECURITY & CRON SECRET
ENCRYPTION_KEY=
CRON_SECRET=
```

**Key generation**

| Secret | Command |
| --- | --- |
| VAPID keys | `npx web-push generate-vapid-keys` |
| `ENCRYPTION_KEY` | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| Prisma schema sync | `npx prisma db push` |

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Roadmap

- Mobile companion app (iOS/Android) with offline task syncing
- Canvas & Blackboard LMS LTI 1.3 gradebook sync
- Integrated WebRTC video channels
- Multi-language internationalization (i18n)

## Explore

- **Live app:** https://www.contritrack.app
- **Read-only demo workspace** (dummy GitHub + Kanban data, no signup): https://www.contritrack.app/demo
- **Developer docs:** https://www.contritrack.app/docs · **Changelog:** https://www.contritrack.app/docs/changelog (v1.0.0 → current)
- **FAQ:** https://www.contritrack.app/faq — searchable answers on getting started, GitHub & fairness, pricing, privacy and troubleshooting
- **Ask Contri:** the floating AI guide on public pages answers from live plan facts + retrieved official FAQs (guests: 20/day, signed-in: 100/day), admits uncertainty when context is insufficient, and preserves the full conversation in the UI
- **Release history:** [CHANGELOG.md](./CHANGELOG.md) · **Security policy:** [SECURITY.md](./SECURITY.md) · **Architecture:** [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## Contributing

Contributions are welcome. Fork the repository, create a feature branch, and submit a pull request.

---

## License

MIT License.

---

## Author

**Manisa Nayak** — Student · Full-Stack Developer · AI Product Builder

| Platform | Link |
| --- | --- |
| GitHub | [@Khushi1310-nayak](https://github.com/Khushi1310-nayak) |
| LinkedIn | [Manisa Nayak](https://www.linkedin.com/in/manisa-nayak-185bb5378/) |

---

<div align="center">

If you found ContriTrack interesting or useful, please consider giving it a **Star** on GitHub.

</div>
