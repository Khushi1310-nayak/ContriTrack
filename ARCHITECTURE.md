# 🏛️ ContriTrack System Architecture & Technical Specification

ContriTrack is a full-stack, AI-powered academic collaboration and telemetry platform engineered for university capstones, student engineering teams, hackathons, and developer communities.

This document details the high-level system architecture, data ingestion pipelines, cryptographic security models, and subsystem communication flows.

---

## 1. 🛠 Core Technology Stack

| Layer | Technologies & Frameworks |
| :--- | :--- |
| **Frontend Framework** | **Next.js 16** (App Router, React Server Components, Server Actions) |
| **Language & Typing** | **TypeScript 5.x** (Strict Mode) |
| **Styling & Animation** | **Tailwind CSS**, **Framer Motion**, **Lucide Icons** |
| **Database & ORM** | **PostgreSQL (Supabase)**, **Prisma ORM (v6)** |
| **Authentication & Identity** | **Firebase Authentication** & **Firebase Admin SDK** |
| **AI Intelligence Engine** | **OpenRouter API** (LLM-based collaboration coaching & sprint wrap-ups) |
| **Email & Alert Delivery** | **Nodemailer** (SMTP Transport) |
| **Developer API & Security** | Next.js REST Route Handlers, **SHA-256 Key Hashing**, In-Memory Token Rate Limiter |
| **Testing & Observability** | **Playwright**, **Sentry** |

---

## 2. 🏛 High-Level System Architecture Diagram

```mermaid
graph TD
    Client["Client Browser (Next.js 16 UI / React 19)"]
    DevClient["External Developer / Bot / CI Pipeline"]

    subgraph AppServer ["Next.js 16 Full-Stack Application Engine"]
        ServerActions["Server Actions (/app/actions)"]
        DeveloperAPI["Developer REST API (/api/developer/...)"]
        CronEngine["Background Sync & Crons (/api/cron/...)"]
        RateLimiter["In-Memory Rate Limiter (60 req/min)"]
    end

    subgraph DatabaseLayer ["Data Persistence & Isolation"]
        Prisma["Prisma ORM Connection Pool"]
        Postgres["PostgreSQL Database (Supabase)"]
    end
    
    subgraph ExternalServices ["External Cloud Services"]
        OpenRouter["OpenRouter AI Engine"]
        GitHub["GitHub REST API (Octokit)"]
        FirebaseAuth["Firebase Auth (Identity & JWT Verification)"]
        SMTP["Nodemailer SMTP Mail Server"]
        Sentry["Sentry Error Telemetry"]
    end

    Client -- "Server Actions (__session Firebase JWT)" --> ServerActions
    DevClient -- "Bearer Auth (ct_live_...)" --> RateLimiter
    RateLimiter --> DeveloperAPI
    Client -- "Sign-In & ID Token Refresh" --> FirebaseAuth
    ServerActions -- "verifyIdToken & Role Checks" --> FirebaseAuth
    
    ServerActions -- "Type-Safe DB Queries" --> Prisma
    DeveloperAPI -- "Parameterized SQL / Prisma" --> Prisma
    CronEngine -- "Scheduled Syncs" --> Prisma
    Prisma <-->|"PostgreSQL Pool"| Postgres
    
    ServerActions -- "Telemetry Summaries" --> OpenRouter
    CronEngine -- "Commit & PR Ingestion" --> GitHub
    ServerActions -- "Alerts, Invites, OTPs" --> SMTP
    AppServer -- "Telemetry Exceptions" --> Sentry
```

---

## 3. 🔄 End-to-End Data Flows & Subsystems

### 3.1. GitHub Telemetry & Jain's Fairness Index Calculation
1. **Repository Ingestion:** Users connect repositories via GitHub OAuth.
2. **Telemetry Streaming:** Background sync workers poll commit logs, author metadata, additions, and deletions from the GitHub REST API.
3. **Fairness Calculation:** The platform calculates **Jain's Fairness Index** across team members:
   $$\mathcal{J}(x_1, x_2, \dots, x_n) = \frac{\left( \sum_{i=1}^n x_i \right)^2}{n \sum_{i=1}^n x_i^2}$$
   where $x_i$ represents the normalized multi-factor contribution score (commits, line changes, deliverable completions).

---

### 3.2. AI Collaboration & Burnout Intelligence (`ai-actions.ts`)
1. **Telemetry Aggregation:** The server aggregates workspace velocity, missed deadlines, task overflow, and late-night activity patterns.
2. **AI Inference:** The payload is sent via server-side HTTPS fetch to the **OpenRouter API**.
3. **Structured Recommendations:** The model returns actionable JSON insights categorized into *Burnout Warnings*, *Free-Rider Flags*, *Parity Adjustments*, and *Sprint Projections*.
4. **Persistence:** Evaluations are persisted in the `AIInsight` and `BurnoutSignal` PostgreSQL tables and surfaced dynamically on the dashboard.

---

### 3.3. Academic Hubs Observatory Network (`/hubs`)
1. **Institutional Hub Routing:** Workspaces link to 5 specialized hubs (`capstone`, `open-source`, `ai-research`, `hackathon`, `faculty-oversight`).
2. **Cross-Project Aggregation:** Aggregates milestone completion rates, repository star/issue metrics, and researcher parity scores across multiple workspaces.

---

### 3.4. Developer REST API Gateway (`/api/developer/...`)
1. **Bearer Token Issuance:** Authenticated workspace members generate `ct_live_[48-hex-chars]` tokens from the Developer Console.
2. **Cryptographic Storage:** Only the SHA-256 hash (`hashedKey`) is stored in PostgreSQL.
3. **Gateway Verification:** `validateApiKey` asserts key validity, checks expiration, validates scoped permissions (`read`, `write`, `read:tasks`, `write:tasks`, `read:metrics`, `admin`), and enforces rate limits (60 req/min).
4. **Live Endpoints Available:**
   - `GET /api/developer/workspaces`
   - `GET /api/developer/tasks` & `POST /api/developer/tasks`
   - `GET /api/developer/analytics`
   - `GET /api/developer/meetings` & `POST /api/developer/meetings`
   - `GET /api/developer/ai/insights`
   - `POST /api/developer/ai/sprint-summary`
   - `GET /api/developer/reports/export-csv` (with CSV formula neutralization)
   - `POST /api/developer/reports/generate-pdf` (generates persistent report snapshots & `/verify/:id` links)
   - `GET /api/developer/hubs` & `GET /api/developer/hubs/:slug` (redacts external workspace member identities)
   - `GET /api/developer/members/presence`
   - `GET /api/developer/standups` & `POST /api/developer/standups`
   - `POST /api/developer/ci/build-event`
   - `GET /api/developer/webhooks` & `POST /api/developer/webhooks` (persisted to `WebhookSubscription` with public HTTPS validation)

---

### 3.5. Real-Time In-App Notifications, Web Push & SMTP Mailer
1. **In-App Delivery:** Persistent notification inbox streaming updates via 10-second polling.
2. **Browser Web Push:** VAPID-authenticated `push` and `notificationclick` listeners in `public/sw.js` display system notifications and route directly to `actionUrl`.
3. **Interactive Threads:** `NotificationReply` model allows inline threaded discussions directly inside notification cards.
4. **Outbound Email:** Nodemailer SMTP transporter dispatches HTML-escaped emails for workspace invites, 2FA OTP verification (`crypto.randomInt`), account recovery, and critical security alerts.

---

### 3.6. Forensic Data Governance & Admin Wipeout (`admin-actions.ts`)
1. **Admin Authorization:** `/admin/*` layout and `admin-actions.ts` / `application-actions.ts` enforce verified server-side admin claims/emails (`requireAdminUser`).
2. **Account Deletion Cascade:** `deleteUserAccountAdmin` executes atomic, forensic cascade deletion across all 20 database tables:
   - `User`, `UserProfile`, `UserSecurity`, `UserActivity`, `UserBackup`, `OTPSession`
   - `Workspace`, `WorkspaceMember`, `Task`, `TaskActivity`, `TaskComment`
   - `ContributionMetric`, `UserContributionAnalytics`, `BurnoutSignal`, `AIInsight`
   - `GitHubAccount`, `ApiKey`, `Report`, `Notification`, `NotificationReply`
3. **Identity Purge:** Synchronously deletes the user from **Firebase Authentication** by UID and email.

---

### 3.7. Payments, Plans & Renewal Lifecycle (`lib/payment-activation.ts`)
1. **Checkout:** Server-side order creation prices plans from `WORKSPACE_PLANS` (Team $5/₹449, Institution $15/₹1,299 per workspace/semester); the client never supplies the amount. ₹1 test purchases are only allowed with Razorpay test keys.
2. **Activation:** `activatePaidPlan` is idempotent across the checkout callback and the signed Razorpay webhook — the payment row is atomically claimed once and the workspace plan period (6 months) is written in the same transaction.
3. **Renewal stacking:** paying again while the same plan is active (including during the 7-day grace period) starts the new period at the current expiry — no paid days are lost and grace days are not double-charged. Plans are never auto-charged; after `planPeriodEndsAt + PLAN_GRACE_DAYS` the workspace lapses to Free (data kept) via `getEffectiveWorkspacePlan`.
4. **Refunds:** `refund.processed` marks the payment `REFUNDED` and downgrades the workspace only when that payment is still the current entitlement (a later renewal payment keeps the plan).
5. **Lifecycle email:** buyers receive a confirmation with valid-from/until dates and renewal terms; owners receive cron reminders 7 days / 1 day before expiry, on expiry, and on the last grace day (`/api/cron/plan-expiry-reminders`, daily 09:00 UTC).

### 3.8. Internal Mail & Notification Dispatch (`lib/email.ts`, `lib/security-mail.ts`, `lib/notifications.ts`)
1. **Trusted-server-only helpers:** notification persistence/push/email, OTP and security-alert mail, and audit logging live in plain `lib/` modules — deliberately *not* `"use server"` files, so they cannot be invoked as public server actions. Callers are authenticated server actions, route handlers, and cron internally.
2. **Founder pings:** new-account creation (hook in `syncUserProfileWithPostgres`) and plan purchases email `FOUNDER_NOTIFICATION_EMAIL` (default the founder inbox). Test-email signups are skipped.
3. **Dispatch reliability:** webhook fan-out and alert emails are awaited in-request where the caller already awaits the parent operation; best-effort sends log failures instead of failing the parent operation.

---

## 4. 🔐 Security & Data Protection

- **Server-Side Auth & Workspace Isolation:** `AuthContext` syncs Firebase ID tokens to an `HttpOnly` `__session` cookie verified via `adminAuth.verifyIdToken` (`src/lib/server-auth.ts`). Server Actions and API routes derive caller identity from the verified token and enforce workspace membership/roles (`requireWorkspaceMember`).
- **Cryptographic OAuth, Webhooks & Backups:** GitHub OAuth `state` is HMAC-SHA256 signed with an `HttpOnly` CSRF nonce cookie; `/api/webhooks/github` verifies `X-Hub-Signature-256`; AES-256-CBC encryption (`src/lib/crypto.ts`) fails closed without `ENCRYPTION_KEY`; and user backups/archives are encrypted at rest.
- **Admin, Cron & Upload Hardening:** Cron endpoints (`/api/cron/*`) require `Authorization: Bearer ${CRON_SECRET}` (timing-safe compare) and accept GET (Vercel Cron) or POST: account purge daily 03:00 UTC, plan-expiry reminders daily 09:00 UTC (which also backstops meeting reminders), and `process-reminders` for ≤15-minute external scheduling on Hobby. The destructive purge action re-verifies the cron bearer or a platform admin server-side. Applicant resumes are stored in a private Supabase bucket and served strictly to admins via `/api/recruitment/resume`.
- **Payments:** Razorpay webhook signatures are verified against the raw body; activation is idempotent (atomic claim), amounts are computed server-side, and refunds downgrade only the entitlement they paid for.
- **API keys:** creation/listing always bind to the authenticated user (client-supplied user IDs are ignored), scopes are whitelisted (`admin` only for platform admins/workspace owners), and both bound and unbound keys are gated on an active Team/Institution plan in `validateApiKey`.
- **Output & Injection Sanitization:** HTML emails and `/api/reports/pdf` escape dynamic fields (`escapeHtml`), URLs are scheme-checked (`sanitizeExternalUrl`), and CSV exports neutralize formula prefixes (`sanitizeCsvCell`).
- **Secret Management:** Sensitive credentials (`OPENROUTER_API_KEY`, `FIREBASE_PRIVATE_KEY`, `ENCRYPTION_KEY`, `CRON_SECRET`, `GITHUB_CLIENT_SECRET`, `GITHUB_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) reside strictly in server-side environment variables and are never exposed to the client bundle.
