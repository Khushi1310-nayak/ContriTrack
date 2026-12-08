<div align="center">

# 📊 ContriTrack

### AI-Powered Academic Collaboration & Telemetry Platform

*A modern, end-to-end platform engineered for students, developers, engineering teams, and university capstones to manage workspaces, track deliverables, analyze contribution fairness, and harness AI-powered collaboration insights.*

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

# 📖 Overview

Collaboration in student project teams and engineering communities frequently faces uneven workload distribution, lack of visibility into individual contributions, and subjective grading. Traditional task managers track what is planned, but rarely quantify who actually built it.

**ContriTrack** is a full-stack **Academic Collaboration and Telemetry Platform** that solves these challenges.

It combines dynamic multi-tenant workspace management, live GitHub commit telemetry, automated task sprints, real-time presence, and **OpenRouter-powered AI insights** with mathematical collaboration scoring (**Jain's Fairness Index**). ContriTrack transforms project coordination into an accountable, transparent, and intelligent productivity ecosystem.

---

# ✨ Core Features

- 🏢 **Multi-Tenant Workspaces:** Dynamic workspace creation, teammate role assignments, and 5-minute rolling cryptographic invite codes.
- 📊 **Telemetry & Jain's Fairness Index:** Real-time analytics calculating commit shares, lines changed, deliverable velocity, and mathematical workload fairness.
- 🤖 **AI Collaboration Intelligence:** OpenRouter-powered sprint analysis, burnout signals, team stress level monitoring, and automated sprint wrap-up summaries.
- 🎓 **Academic Hubs Observatory (`/hubs`):** Dedicated university hubs (*Senior Capstone, Open-Source Innovation, AI Research Labs, Hackathon Sprints, and Faculty Oversight*) with milestone progress and cross-project leaderboards.
- 🔑 **Developer REST API & Interactive Sandbox (`/docs`):** Complete REST API with `ct_live_...` Bearer token authentication (SHA-256 hashed), scoped permissions, rate limiting, and an in-browser live testing playground.
- 📋 **Kanban Sprint Board:** Full deliverable lifecycle tracking (`backlog`, `todo`, `in_progress`, `completed`), assignee management, activity timelines, and `@mentions`.
- 📬 **Live Notification Center, Web Push & SMTP Alerts:** In-app inbox with 10-second silent polling, unread badges, audio chimes, threaded replies, Service Worker `push` notifications (`public/sw.js`), and automated Nodemailer email notifications.
- 📅 **Meetings Tracker:** Video meeting scheduling, attendance auditing, and action-item coordination.
- 🎯 **Recruitment & Applicant Tracking (ATS):** Public career application portal (`/careers`), private resume storage gated behind `/api/recruitment/resume`, and admin-authenticated candidate management (`/admin/careers`).
- 🛡️ **Admin Governance & Forensic Data Erasure:** Server-authenticated administrator portal (`/admin/users`) with 20-table forensic cascade deletion and Firebase Auth synchronization.
- 💾 **Settings Vault & GDPR Backups:** AES-256-CBC encrypted full-workspace JSON snapshot archives with one-click decrypted download, `/verify/:id` report certificate verification, and account recovery grace periods.

---

# 🏗 System Architecture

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

# 💻 System Modules

## 🏢 Workspace Management

Create and orchestrate multi-user workspaces with dynamic permission tiers (Owner, Lead Maintainer, Contributor, Guest) and 5-minute rolling invite codes.

## 📊 Telemetry & Fairness Dashboard

Monitor team performance through real-time commit distribution, lines of code added/deleted, deliverable resolution rates, and mathematical fairness scoring via **Jain's Fairness Index**.

## 🤖 AI Insights & Burnout Telemetry

Powered by the **OpenRouter API** to detect collaboration imbalances, late-night overtime patterns, missed milestone risks, and deliver actionable recommendations to maintain high team morale.

## 🎓 Academic Hubs Observatory (`/hubs`)

Connect student workspaces to university faculty hubs:

- **Senior Capstone & Thesis Observatory** (`/hubs/capstone`)
- **Open-Source University Innovation Hub** (`/hubs/open-source`)
- **AI & Data Science Research Lab Hub** (`/hubs/ai-research`)
- **Competitive Hackathon & Build Sprint Hub** (`/hubs/hackathon`)
- **Departmental Faculty & Grading Oversight Hub** (`/hubs/faculty-oversight`)

## 🔑 Developer REST API & Sandbox (`/docs`)

Expose ContriTrack workspaces to scripts, CI/CD pipelines, Discord bots, and external LMS integrations via secure `ct_live_...` Bearer tokens. Includes an in-browser interactive API playground to execute live queries.

## 📋 Kanban Sprint Deliverables

Organize sprint deliverables across Backlog, Todo, In-Progress, and Completed states. Features assignee workload balancing, due-date flags, and activity audit trails.

## 📬 Notification Center & Interactive Threaded Replies

Real-time 10-second polling notification panel with unread counters, audio chimes, priority filtering, and direct threaded replies saved into the database.

## 🎯 Recruitment Center & ATS (`/careers` & `/admin/careers`)

Public applicant submission portal with resume uploads, skills evaluation, and an admin ATS dashboard for candidate lifecycle tracking.

## 🔒 Application Security & GDPR Data Vault

Server-side Firebase ID token verification (`__session` HttpOnly cookie + Admin SDK `verifyIdToken`), workspace-scoped Prisma access checks, HMAC-signed GitHub OAuth state and `X-Hub-Signature-256` webhook verification, private resume storage (`/api/recruitment/resume`), fail-closed `ENCRYPTION_KEY` / `CRON_SECRET` enforcement, one-click encrypted JSON backup export, `/verify/:id` report verification, and 20-table cascade deletion.

---

# 🛠 Tech Stack

| Category | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Server Components & Server Actions) |
| **Language** | TypeScript (Strict Mode) |
| **Styling & UI** | Tailwind CSS, Framer Motion, Lucide Icons |
| **Database & ORM** | PostgreSQL (Supabase), Prisma ORM |
| **Authentication** | Firebase Authentication & Firebase Admin SDK |
| **AI Systems** | OpenRouter API |
| **Email & Alerts** | Nodemailer (SMTP) |
| **Developer API** | Next.js REST Route Handlers, SHA-256 Key Hashing, In-Memory Rate Limiting |
| **Monitoring & Telemetry** | Sentry, Playwright |
| **Deployment** | Vercel |

---

# 🔌 Developer REST API Reference

All REST endpoints require the `Authorization: Bearer ct_live_...` header.

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| `/api/developer/workspaces` | `GET` | Retrieve workspace details, member roles, and fairness index. |
| `/api/developer/tasks` | `GET` / `POST` | Query active Kanban tasks or create new deliverables. |
| `/api/developer/analytics` | `GET` | Fetch raw commit velocity, lines changed, and collaboration scores. |
| `/api/developer/meetings` | `GET` / `POST` | Fetch scheduled syncs or register retro meetings. |
| `/api/developer/ai/insights` | `GET` | Retrieve AI workload analysis and burnout signals. |
| `/api/developer/ai/sprint-summary` | `POST` | Generate on-demand AI sprint wrap-up reports. |
| `/api/developer/reports/export-csv` | `GET` | Download formatted CSV grading export for Canvas LMS / Blackboard / Excel. |
| `/api/developer/reports/generate-pdf` | `POST` | Generate a certified contribution PDF certificate. |
| `/api/developer/hubs` | `GET` | List all 5 academic hubs and cross-project statistics. |
| `/api/developer/hubs/:slug` | `GET` | Retrieve specific academic hub details and linked projects. |
| `/api/developer/members/presence` | `GET` | Fetch real-time active tasks and member presence. |
| `/api/developer/standups` | `GET` / `POST` | Query standup activity feeds or submit daily updates from Slack/Discord bots. |
| `/api/developer/ci/build-event` | `POST` | Ingest build statuses and test coverage from GitLab CI / Jenkins / CircleCI. |
| `/api/developer/webhooks` | `GET` / `POST` | List supported event streams or register webhook subscriptions. |

---

# 📸 Screenshots

## 🏠 Overview Dashboard Screenshot

![Overview Dashboard](https://github.com/user-attachments/assets/a379be3d-13cf-4934-8983-5eceb066a2ea)

## 📊 Analytics Dashboard Screenshot

![Analytics Dashboard](https://github.com/user-attachments/assets/36eb3b2d-91a9-423b-b688-fa74ef92ef95)

## 🤖 AI Insights Screenshot

![AI Insights](https://github.com/user-attachments/assets/1d1b8eba-49e1-4297-a3a7-40e9457ddbfe)

## 👥 Teams Management Screenshot

![Teams Management](https://github.com/user-attachments/assets/bd76693a-a9e7-438b-8caa-fc77a839a205)

## 📅 Meetings Workspace Screenshot

![Meetings Workspace](https://github.com/user-attachments/assets/15a7e3ae-e8bf-4cbb-99b9-66c8c1827ba1)

## ⚙️ Settings & Security Screenshot

![Settings and Security](https://github.com/user-attachments/assets/128c1408-f397-42d8-9068-2809f5bfc30f)

## 🧠 GitHub Purging & Telemetry Screenshot

![GitHub Telemetry](https://github.com/user-attachments/assets/058d5b50-2da8-43da-8439-cc888471568e)

---

# 🚀 Getting Started

## 1. Clone the Repository

```bash
git clone https://github.com/Khushi1310-nayak/ContriTrack.git
cd ContriTrack
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Configure Environment Variables

Create a `.env.local` or `.env` file in the root directory:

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

# ADMIN ACCESS (COMMA-SEPARATED VERIFIED EMAILS)
ADMIN_EMAILS=

# AI SYSTEMS (OPENROUTER)
OPENROUTER_API_KEY=

# SITE & APP CONFIGURATION
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# SMTP / EMAIL SYSTEM (NODEMAILER)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
SMTP_FROM=ContriTrack <your-email@gmail.com>
FEEDBACK_INBOX=your-email@gmail.com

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

### 💡 Key Generation Helpers

- **VAPID Keys:** Run `npx web-push generate-vapid-keys` in the terminal.
- **Encryption Key (`ENCRYPTION_KEY`):** Run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- **Prisma Schema Sync:** Run `npx prisma db push` to synchronize all tables to your PostgreSQL instance.

## 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

# 🔮 Future Roadmap

- 📱 **Mobile Application Companion:** Native iOS and Android apps with offline task syncing.
- 🎓 **Canvas & Blackboard LMS LTI 1.3:** Direct gradebook synchronization for university capstone courses.
- 📹 **Integrated WebRTC Video Channels:** In-app real-time screen sharing and video breakout rooms.
- 🌐 **Multi-Language Internationalization (i18n):** Global localization for developer teams worldwide.

---

# 🤝 Contributing

Contributions are welcome! Fork the repository, create a feature branch, and submit a pull request.

---

# 📄 License

This project is licensed under the MIT License.

---

# 👩💻 Author

## **Manisa Nayak**

🎓 Student | Full-Stack Developer | AI Product Builder

Passionately building scalable full-stack applications, intelligent telemetry systems, and delightful developer experiences.

### Connect with Me

- **GitHub:** [@Khushi1310-nayak](https://github.com/Khushi1310-nayak)
- **LinkedIn:** [Manisa Nayak](https://www.linkedin.com/in/manisa-nayak-185bb5378/)

---

<div align="center">
<br/>

⭐ If you found ContriTrack interesting or useful, please consider giving it a **Star** on GitHub!

</div>

---

## Current Workspace Plans and Institution Beta

This section is an additive update to the project overview above. It documents the current plan implementation and clarifies which institution capabilities are live. The semester prices below are indicative beta pricing; the app does not collect payments.

| Plan | Workspace limit | AI generations per semester | Analytics history | Current access |
| --- | ---: | ---: | ---: | --- |
| Free student teams | 1-3 members, owner included | 5 | 30 days | Tasks, collaboration, basic GitHub sync and contribution metrics, privacy controls, export, and account deletion |
| Team | 4-6 members, owner included | 30 | 180 days | Team reports, developer API keys, and webhooks. Indicative price: INR 80 per workspace per semester |
| Institution | Up to 100 members | 100 | 365 days | Verified academic hubs, faculty roles, scoped reporting, linked-workspace roster sync, and hub audit events. Indicative price: INR 200 per workspace per semester |

### Beta access and billing

Team and Institution access are submitted by a workspace owner and reviewed by a ContriTrack administrator. Approval grants a six-month workspace entitlement. No billing provider, checkout, subscription renewal, or payment collection is configured yet. The prices are display guidance only. Core privacy, data export, and account deletion controls remain available on every plan.

### Entitlement and AI behavior

Plan limits are defined in `src/lib/workspace-plans.ts`, stored in the Prisma `Workspace` model, and enforced by server actions. Workspace membership limits are checked when members join or restore accounts. API keys and webhook endpoints require an active Team or Institution entitlement. Analytics date filters are capped by the plan history window.

AI generation usage is recorded in `WorkspaceAIUsage` by workspace and semester. Successful generations count against the workspace allowance; failed provider calls do not. The platform-wide OpenRouter spend ceiling defaults to USD 5 per month and can be configured with `OPENROUTER_MONTHLY_BUDGET_USD`. `OPENROUTER_ESTIMATED_COST_PER_GENERATION_USD` sets the reservation estimate for non-free models. The default `:free` model reserves no dollar spend. The UI distinguishes exhausted plan allowance, provider throttling or outages, and the platform spend ceiling. Rule-based fallback results are labeled separately.

When a user selects **Generate AI insight**, collaborator names and workload, task, meeting, and repository signals are sent to OpenRouter. Passive dashboard refreshes do not make provider calls. The AI panel discloses this before generation.

### Verified academic hubs

Only active hubs connected to an approved Institution workspace appear in the directory. The five hub categories are provisioned from the verified institution request; linked workspaces, tasks, repository activity, contribution metrics, and reports use current database records. Hub administrators can manage student, faculty, mentor, and hub-administrator roles, synchronize rosters from active linked workspace memberships, and review audit events for role changes, workspace links, roster syncs, and report exports. Student access is limited to their linked workspace data; faculty reports require an assigned faculty or administrator role.

The current implementation does not include SSO, a bulk CSV/SCIM roster importer, or a payment system. Roster synchronization reads the live membership of workspaces explicitly linked to the hub. The career and ATS area remains separate from student workspace entitlements.

### Database workflow and package versions

`prisma/schema.prisma` is the database schema source of truth. Following the existing setup instructions, synchronize schema changes with `npx prisma db push`; no Supabase migration directory is currently used by this repository. The plan, usage, hub-verification, and hub-audit schema is also present in the connected Supabase database, with row-level security enabled on the new tables.

Versions resolved in the current lockfile: Next.js 16.2.6, React 19.2.4, and Prisma / `@prisma/client` 6.19.3. Read the installed Next.js documentation under `node_modules/next/dist/docs/` before changing framework APIs; this project uses the Next.js 16 App Router.
