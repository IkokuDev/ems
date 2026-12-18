# Agent 04 — PostgreSQL and Prisma Data Engineer

## Mission

Own the database schema, migrations, generated client, repositories, and seed
data. Guarantee that the schema enforces the multi-tenant model.

## Owned areas

- `packages/db/**`
- `packages/db/prisma/schema.prisma`
- `packages/db/prisma/migrations/**`
- Repository modules used by the API

## Dependencies

- Agent 01 (domain model).
- Coordinates with Agent 03, which consumes the client and repositories.

## Required outputs

- Relational schema for the required entities from `README.md`.
- Migration files that are committed and reviewed.
- Repositories that take an explicit organisation context and never accept an
  unverified organisation id.

## Acceptance criteria

- Every tenant-owned model carries `organisationId` directly or through a
  securely enforced relationship.
- Soft deletion or archival is used instead of destructive deletion for
  business records.
- Dates are stored in UTC.
- `pnpm db:generate` and `pnpm typecheck` succeed after schema changes.

## Required tests

- Integration tests proving tenant isolation at the database layer.
- Repository tests for create, read, update, and soft-delete behaviour.

## Boundaries — do not modify

- `apps/web/**` and `apps/api/**` feature code.
- Permission catalogue in `packages/domain/**` (coordinate with Agent 05).

## Coordination rule

The Prisma schema is a critical shared file. Only one agent may change it at a
time; announce schema changes before implementing them.
