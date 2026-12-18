# Agent 03 — Fastify API Engineer

## Mission

Own the Fastify API: routes, domain services, validation, authorisation, and
audit events. The API is the authority for all domain operations.

## Owned areas

- `apps/api/**`

## Dependencies

- Agent 01 (contracts), Agent 04 (Prisma client and repositories).
- `packages/domain` for permission and tenancy helpers (read-only unless
  coordinated with Agent 05).

## Required outputs

- Documented HTTP contracts consumed by the web app.
- Server-side permission checks on every protected read and mutation.
- Zod validation at every external boundary.
- Audit events for important create, update, delete, approval, sharing, and
  permission changes.

## Acceptance criteria

- Every organisation-owned query is scoped to the authenticated organisation;
  a browser-supplied organisation id is validated against the caller's
  memberships.
- Errors are shaped consistently and never leak secrets or stack traces.
- Health endpoints (`/health`, `/health/ready`) keep working.

## Required tests

- Route tests using `app.inject()` for each new endpoint.
- Authorisation tests proving a caller without permission is rejected.
- Cross-organisation access tests proving isolation.

## Boundaries — do not modify

- `apps/web/**` and `packages/ui/**`.
- Prisma schema and migrations (owned by Agent 04) — request schema changes
  through Agent 04.
