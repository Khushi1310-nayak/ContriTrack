# Contributing to ContriTrack

Thanks for helping improve ContriTrack. Contributions are welcome for bug fixes, features, documentation, accessibility, and design.

## Before you start

- Check the [open issues](https://github.com/Khushi1310-nayak/ContriTrack/issues) and existing pull requests for related work.
- For a substantial change, open an issue or discussion first so the scope can be agreed on. You do not need an assignment for a small documentation fix.
- Follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Development setup

ContriTrack uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Prisma, Supabase, Firebase Authentication, and several optional integrations. Use Node.js 20.9 or newer and npm.

1. Fork and clone the repository, then enter the project directory.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and configure the services needed for the area you are working on. Never commit real credentials. For a minimal local setup, start with the variables documented in [README.md](README.md); database-backed features need a working database and generated Prisma client.
4. Run `npx prisma generate`. If you intend to use database-backed features, configure a development database before running `npx prisma db push`.
5. Start the app with `npm run dev` and open `http://localhost:3000`.

Read the applicable guide in `node_modules/next/dist/docs/` before changing Next.js APIs or conventions. This repository uses Next.js 16, whose behavior may differ from older versions.

## Changes and pull requests

- Keep changes focused and follow nearby code patterns.
- Validate user input on the server as well as in the UI. Keep secrets server-side and avoid logging credentials or sensitive user data.
- Add or update relevant automated coverage when changing behavior. The project has Playwright tests in `tests/`; its current `playwright.config.ts` points at the deployed site, so review that configuration before running browser tests.
- Run `npm run lint` and, where relevant, `npm run build` before opening a pull request.
- Use a descriptive branch name such as `feature/feedback-page`, `fix/mobile-overflow`, or `docs/setup-guide`.
- Use [Conventional Commits](https://www.conventionalcommits.org/) where practical, for example `feat: add feedback form` or `docs: refresh contributor setup`.
- In the pull request, explain the reason for the change, summarize the implementation, list the checks you ran, and link any related issue.

## Reporting bugs and security issues

Use the [issue tracker](https://github.com/Khushi1310-nayak/ContriTrack/issues) for reproducible bugs and feature requests. Do not post security vulnerabilities in public issues; follow [SECURITY.md](SECURITY.md) instead.
