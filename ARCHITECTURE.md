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
| Contri assistant | `src/lib/assistant-knowledge.ts`, `/api/assistant/chat`, `ContriAssistant.tsx` | Live pricing facts from `workspace-plans.ts`, intent-based FAQ retrieval, deterministic direct answers, page-aware public guide (streaming), full UI history + bounded API context, safe internal links, daily limits + monthly budget kill-switch, hard guardrails |
| FAQ content | `src/lib/faq-data.ts` | Single source of truth rendered by `/faq` and consumed by Contri |
| Rate limits | `src/lib/rate-limit.ts` | DB-backed fixed windows — consistent across serverless instances |
| Webhooks out | `src/lib/webhook-dispatcher.ts` | `task.created` · `task.completed` · `fairness.threshold_alert` |
| Crons | `src/app/api/cron/*` + `.github/workflows/meeting-reminders-cron.yml` | Purge (03:00) · plan-expiry reminders (09:00) · meeting reminders every 15 min via GitHub Actions (Vercel Hobby crons are daily-only) + opportunistic in-app sweeps |
| GitHub sync | `src/lib/github-service.ts` | Paginated (≤1,000 newest commits, ≤500 PRs/issues/collaborators per run), retried + batched detail fetches, real line stats only — failures keep existing numbers |
| AI quotas | `src/app/actions/ai-actions.ts` | Transactional per-semester reservations (plan limits from `workspace-plans.ts`); on exhaustion, refreshes fall through to fresh rule-based insights instead of empty results |

### Contri — public AI guide (`/api/assistant/chat`)
1. **Knowledge:** dynamic plan/pricing facts are generated at request time from `src/lib/workspace-plans.ts` (today's date + launch-offer status), combined with intent-relevant FAQs retrieved from `src/lib/faq-data.ts` (the same data behind `/faq`) and page-specific public context. No secrets or internal details are ever included. The founder's name and public support email are included at the founder's request, shared only for founder/support contact asks.
2. **Direct answers & fallback:** high-confidence pricing, API, hub, refund, member-limit, and FAQ questions return deterministic grounded answers without model spend. Follow-ups and ambiguous questions go to OpenRouter with the retrieved context; if all upstream models fail, an intent-aware FAQ fallback answers known questions and otherwise fails honestly.
3. **Guardrails:** product-only scope, dynamic facts override FAQ text on price conflicts, no claims of access to private workspace/account data, admits uncertainty when context is insufficient, refuses prompt/secret extraction, ignores instruction-like user content, and restricts rendered links to an internal allowlist.
4. **Limits:** guests 20/day per IP, signed-in 100/day, admins 500/day (DB buckets), plus a 20,000/month global kill-switch. OpenRouter model via `ASSISTANT_MODEL` with a free-tier fallback model chain on upstream rate limits.
5. **Surface:** floating widget on public pages only (hidden on dashboard/admin/auth), page-aware suggestions, contextual follow-up chips, full visible conversation history, and bounded recent context sent to the model.

## Plans

| Plan | Members | AI / semester | History | Price |
|---|---|---|---|---|
| Free | 1–4 | 5 | 30 days | ₹0 |
| Team | 5–6 | 30 | 180 days | $2 / ₹199 launch until 30 Jan 2027, then $5 / ₹449 (auto-reverts; helpers in `workspace-plans.ts`) |
| Institution | up to 100 | 100 | 365 days | $15 / ₹1,299 |

## Read next

- [README](./README.md) — setup, features, screenshots
- [SECURITY](./SECURITY.md) — how we protect accounts and data
- [CHANGELOG](./CHANGELOG.md) — version history
- Live docs: https://www.contritrack.app/docs
