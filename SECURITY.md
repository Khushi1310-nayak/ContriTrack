# Security Policy

## Supported versions

ContriTrack is currently at version 1.5.0. Security fixes are made against the current default branch. There are no separately maintained release branches at this time; when a newer release is published, upgrade to it to receive fixes.

## Hardening notes (current)

- **Auth:** workspace/API access derives from the verified Firebase session (`requireAuthenticatedUser` / `requireWorkspaceMember`); 2FA withholds the session cookie until the OTP challenge passes. API keys are always bound to the authenticated user, scopes are whitelisted, and developer-API access is plan-gated for bound and unbound keys alike.
- **Payments:** Razorpay amounts are computed server-side, webhook signatures are verified, activation is idempotent, and refunds downgrade only the entitlement they paid for.
- **Internal helpers:** notification creation, OTP/security mail, and audit logging run only from trusted server code (`src/lib/notifications.ts`, `src/lib/security-mail.ts`) — they are not invocable as public endpoints. Destructive cron actions re-verify `CRON_SECRET` or platform admin server-side.
- **Plan lifecycle:** paid plans include a 7-day grace period after expiry; reminder emails go out 7 days / 1 day before expiry, on expiry, and on the last grace day.

## Reporting a vulnerability

Please do not report security vulnerabilities in public GitHub issues or pull requests. Email **[khushinayak127@gmail.com](mailto:khushinayak127@gmail.com)** with a description, affected area or version, steps to reproduce, and potential impact. Avoid sending real user data, passwords, tokens, or other secrets; use a safe proof of concept.

The maintainer will acknowledge reports as soon as practical and coordinate next steps with the reporter. Please allow time for investigation and a fix before sharing details publicly. We do not currently publish a guaranteed response-time SLA.

## Secret handling

- Keep credentials in local environment files or the deployment provider's secret store. `.env.example` contains placeholders and is safe to commit; `.env` and `.env.local` must not be committed.
- If a credential is accidentally exposed, revoke or rotate it immediately and notify the maintainer.
- Do not include secrets or private user information in issues, logs, screenshots, or test fixtures.
