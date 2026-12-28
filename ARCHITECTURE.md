# ContriTrack Architecture

**The short version:** students work in team workspaces; ContriTrack records tasks, meetings and GitHub activity, then turns that into a fairness score and professor-ready reports.

```mermaid
flowchart LR
    subgraph Client["Browser"]
        A["Landing · Auth · Dashboard"]
    end
    subgraph App["Vercel — Next.js 16 (app + server actions + API routes)"]
        B["Auth & 2FA gate"]
        C["Workspaces · Tasks · Meetings"]
        D["GitHub sync"]
        E["Payments · Plans"]
        F["Cron jobs"]
    end
    subgraph Data["Supabase PostgreSQL + Prisma"]
        G[("Users · Workspaces · Tasks")]
        H[("Payments · Reports · API keys")]
    end
    A --> B --> C
    C --> D
    D --> G
    C --> G
    E --> H
    F --> E
    X["GitHub"] --> D
    Y["Razorpay"] --> E
    Z["SMTP mail"] --> C
```

## Stack at a glance

| Layer | Choice |
|---|---|
| App | Next.js 16 · TypeScript · Tailwind · Framer Motion |
| Auth | Firebase Auth (+ Admin SDK verification, app-managed 2FA OTP) |
| Data | Supabase PostgreSQL via Prisma · Firestore cache |
| GitHub | Octokit sync (commits, PRs, collaborators) |
| AI | OpenRouter (sprint summaries, workload & burnout insights) |
| Payments | Razorpay (one-time per-semester orders, signed webhooks) |
| Mail | SMTP via Nodemailer · Web Push via VAPID |
| Hosting | Vercel (daily crons, `www.contritrack.app`) |

## How the pieces fit

| Flow | Path |
|---|---|
| Sign-in | Firebase → server session cookie → 2FA proof if enabled → dashboard |
| Daily work | Workspace → Kanban tasks · meetings · GitHub sync → contribution metrics |
| Fairness | Jain's Fairness Index over recorded activity → dashboard + PDF/CSV reports |
| Upgrade | `/upgrade` → Razorpay order → signed webhook → plan activated (6 months) → confirmation email |
| Renewal | Reminder emails at 7d / 1d before expiry → 7-day grace → Free (data kept) |

## Key subsystems

| Area | Where it lives | Notes |
|---|---|---|
| Notifications | `src/lib/notifications.ts` | DB + Web Push + email alerts; trusted server code only |
| Security mail | `src/lib/security-mail.ts` | OTP & alert mail, audit logging (pre-session safe) |
| Founder/buyer mail | `src/lib/email.ts` | Signup & purchase pings, plan confirmations, expiry reminders |
| Rate limits | `src/lib/rate-limit.ts` | DB-backed fixed windows — consistent across serverless instances |
| Webhooks out | `src/lib/webhook-dispatcher.ts` | `task.created` · `task.completed` · `fairness.threshold_alert` |
| Crons | `src/app/api/cron/*` | Purge (03:00) · plan-expiry reminders (09:00) · meeting reminders backstop |

## Plans

| Plan | Members | AI / semester | History | Price |
|---|---|---|---|---|
| Free | 1–4 | 5 | 30 days | ₹0 |
| Team | 5–6 | 30 | 180 days | $5 / ₹449 |
| Institution | up to 100 | 100 | 365 days | $15 / ₹1,299 |

## Read next

- [README](./README.md) — setup, features, screenshots
- [SECURITY](./SECURITY.md) — how we protect accounts and data
- [CHANGELOG](./CHANGELOG.md) — version history
- Live docs: https://www.contritrack.app/docs
