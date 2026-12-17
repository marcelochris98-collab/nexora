<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Nexora project instructions

## Project context

- Nexora is a modular monolith for Jobs, Services and Career, initially focused
  on Cameroon. Follow the approved project documentation and work on one ticket
  at a time in the active sprint.
- Read the relevant guides under `node_modules/next/dist/docs/` before changing
  Next.js APIs. This installed Next.js version may differ from familiar Next.js
  conventions.
- The full V4 specification is a local, ignored document. Never recreate,
  publish, or claim to have read it when it is unavailable. Public project
  documentation records only approved technical decisions; consult the owner
  before publishing private business or legal material.
- The V4 supplement is the current decision record where older embedded
  material conflicts with it. Treat unresolved implementation details as open
  until verified by migrations and tests.

## Engineering boundaries

- Keep the application a modular monolith. Do not introduce microservices,
  Redis, Elasticsearch, an ORM, or other infrastructure without a demonstrated
  need and owner approval.
- Preserve TypeScript strictness, server/client boundaries, privacy by default,
  accessible mobile-first UI, and the existing design identity.
- Do not invent business rules, legal conclusions, photographs, logos,
  testimonials, partners, or production data. Ask for missing approved assets.
- Validate inputs at boundaries. Keep secrets server-side and never commit
  secrets, real personal data, the full V4 PDF, or files under `docs/private/`.
- Add only dependencies and abstractions required by the active ticket.

## Authentication design

- Use the shared fullscreen `AuthLayout` described in
  `docs/design/brand-guidelines.md`. From 1024 px, use two equal columns
  with the approved photograph and brand content on the left and the white
  form on the right. Keep the page free of outer gutters, frames, shadows,
  corner decorations, and the general header and footer.
- Below 1024 px, show the back link, official logo and form on white.
  Load the authentication photograph only at the desktop breakpoint and
  allow the page to scroll naturally at every viewport height.
- Use `AuthNavigation` above the form. Link to the homepage from login and
  to login from the other public authentication routes.

## Workflow

- Work only on the active ticket and its acceptance criteria. Report blockers
  and wait for owner validation before starting another ticket.
- Create feature branches from `develop`; use Conventional Commit prefixes.
  Never force-push or merge automatically to `main`.
- Run the smallest relevant checks, then report their actual results. Do not
  claim unimplemented features or unrun tests as complete.
- Keep routes thin and add module structure only when implementing a real
  use-case. Server Components are the default; use Client Components only for
  browser interaction.

## Jobs acceptance

- Use fictional records for browser tests and staging. Keep generated
  screenshots in `test-results/` and review the approved photo status in
  `docs/design/image-licenses.md` before publication.
- The Sprint 2 Playwright suite captures the public, account and admin Jobs
  screens at the six widths documented in `docs/design/brand-guidelines.md`.
  Keep the fullscreen authentication layout covered by the same run.

## Services acceptance

- Run the four-account Services journey with
  `pnpm test:e2e service-receipt.spec.mjs` on the local stack. Use fictional
  data and keep the six-size capture matrix under `test-results/`.
- Keep the catalogue projection public, participant workspaces private,
  and administrative selection behind AAL2 with verified TOTP.
- Preserve the request lock, prior commercial agreement and atomic audit
  when changing attribution. Re-run the SQL and concurrent-browser checks.
- Prepare the staging pull request without merging or deploying until the
  owner authorizes those steps. Use the dedicated staging Supabase project
  and protected Worker for the subsequent remote checks.

## Project checks

Install reproducibly with `pnpm install --frozen-lockfile`. Available checks:
`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `pnpm test`.
`pnpm test` runs unit tests and the local Supabase SQL suite; the database
portion requires the local stack to be running. The identity checks
`pnpm test:integration` and `pnpm test:e2e` also use local Supabase and Mailpit.
The browser suite needs a production build and Google Chrome.
