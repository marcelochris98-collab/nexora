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
  on Cameroon. Follow the approved project documentation and work on one Sprint
  0 ticket at a time.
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

## Approved brand and media

- Use the approved Nexora name, slogan, palette, typography and official PNG
  assets documented in `docs/design/brand-guidelines.md`.
- Read brand asset paths and identity values from `src/config/brand.ts`; do not
  redraw, recolor, distort or recompose the official logo.
- Do not commit or reference stock photographs until commercial use, image
  rights and redistribution in the public repository are verified and recorded
  in `docs/design/image-licenses.md`. Keep uncertain files local and untracked.
- Never present stock-photo subjects as Nexora users, employees or partners.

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

## Project checks

Install reproducibly with `pnpm install --frozen-lockfile`. Available checks:
`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, and `pnpm build`.
Database, unit, integration, and E2E scripts are added by their respective
Sprint 0 tickets, not assumed to exist beforehand.
