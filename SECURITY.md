# Security Policy

**ContriTrack is at v1.5.0.** Fixes land on `main`; move to the newest release to get them.

## Found a problem?

Email **khushinayak127@gmail.com** — privately, never as a public issue.

| Include | Skip |
|---|---|
| What you found + where | Real passwords, tokens, or user data |
| Steps to reproduce | Public posts before a fix exists |
| Impact you expect | — |

We acknowledge as soon as practical and coordinate disclosure with you. There's no guaranteed response-time SLA yet.

## How we protect you — in plain words

| Area | What happens |
|---|---|
| Sign-in | Firebase-verified identity on server calls; workspace membership/role is checked for dashboard and workspace actions; developer API routes enforce key plan, scope, workspace binding, and rate limits |
| Platform admin | `/admin/*` and admin server actions are restricted to the founder's verified email (`khushinayak127@gmail.com`); workspace Owner/Admin roles and custom Firebase admin claims never grant platform-admin access |
| 2FA | Session cookie is withheld until the OTP passes — including for direct token (Bearer) calls |
| Sessions | Revoked/changed-password tokens are rejected (`checkRevoked`), not just expired ones |
| API keys | Stored hashed, scope-whitelisted, and gated behind Team/Institution plans — bound and unbound alike |
| Payments | Amounts set server-side; Razorpay signatures verified; activation is idempotent; refunds downgrade only what they paid for |
| Secrets at rest | Tokens encrypted with AES-256-GCM (v2); legacy AES-CBC ciphertexts still decrypt during migration; signing uses a separate derived key |
| Mail | Production fails loudly if SMTP is unset — OTP flows never fake a "sent" state |
| Rate limits | Database-backed windows shared across all server instances |
| Contri guide | Public FAQ/live-plan-grounded assistant; refuses prompt/secret extraction and private-data requests, allows only internal ContriTrack links, and is separately rate-limited by visitor/IP with a monthly global cap |
| Plans | 7-day grace after expiry; reminder emails at 7d / 1d / expiry / last grace day |

```mermaid
flowchart LR
    U["User"] -->|signs in| F["Firebase Auth"]
    F --> S{"2FA on?"}
    S -->|yes| O["OTP challenge"]
    S -->|no| C["Session cookie"]
    O --> C
    C --> A["App — every action re-verified"]
```

## Secrets

- Real credentials live only in `.env` (local) or Vercel env vars — never committed.
- `.env.example` contains placeholders only and is safe to share.
- Exposed a credential? Revoke/rotate it immediately and tell the maintainer.

## Versions

| Version | Support |
|---|---|
| 1.5.x (current) | ✅ Security fixes |
| Older | ⬆️ Upgrade to current |
