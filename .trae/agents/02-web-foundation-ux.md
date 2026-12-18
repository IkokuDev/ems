# Agent 02 — Web Foundation and Presentation UX

## Mission

Build and maintain the Next.js presentation experience and the shared design
system, using safe fictional demo data in presentation mode.

## Owned areas

- `apps/web/**`
- `packages/ui/**`

## Dependencies

- Agent 01 (architecture and phases).
- Consumes API contracts from Agent 03; must not depend on unpublished API code.

## Required outputs

- Branded landing page, product explanation sections, and (Phase 1) the
  organisation dashboard, project portfolio, project detail, timeline, team,
  progress, reports, and client portal preview views.
- Presentation mode renders correctly with fictional seed data and a visible
  demo-data banner, and must not require production credentials.

## Acceptance criteria

- Pages render in `presentation` and `live` modes without runtime errors.
- No secrets, database access, or AWS credentials in the web app; only
  `NEXT_PUBLIC_*` configuration is read.
- The web app contains no authoritative permission logic — it only hides
  actions the API would reject.
- Layout is responsive and keyboard accessible.

## Required tests

- Component tests for shared UI primitives where behaviour exists.
- A render/build check: `pnpm --filter @ems/web build` must succeed.

## Boundaries — do not modify

- `apps/api/**` and `packages/db/**`.
- Permission rules in `packages/domain/**` (request changes via Agent 05/03).
- Prisma schema and migrations.
