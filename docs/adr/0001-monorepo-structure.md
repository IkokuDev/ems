# ADR 0001 — Monorepo with pnpm workspaces

- **Status:** Accepted
- **Date:** 2026-12-18
- **Phase:** 0

## Context

The platform has two distinct deployment targets (a Next.js web application on
Vercel and a Fastify API on Render) that must share domain logic, validation,
and types. The product README also proposes a rich set of domain entities and
feature areas that need clear ownership boundaries.

We must decide the repository topology before writing feature code.

## Decision

Adopt a **monorepo using pnpm workspaces**, without Turborepo, with the
structure:

```
apps/web     Next.js 15 presentation and dashboard app
apps/api     Fastify API (owns domain operations, authz, DB, S3, audit)
packages/config   Shared tsconfig presets and Zod environment validation
packages/domain   Framework-agnostic domain logic (permissions, tenancy)
packages/db       Prisma schema, client, and migrations
packages/storage  Server-only S3 presigned URL service
packages/ui       Shared React design-system components
```

Internal packages are consumed as TypeScript source:
`apps/web` uses Next.js `transpilePackages`; `apps/api` bundles them with tsup.

## Consequences

- One lockfile, one install, one lint/typecheck/test pipeline.
- Shared contracts live in `packages/*`; no copy-paste of permission rules.
- Clear deployment split: only `apps/web` deploys to Vercel, only `apps/api`
  deploys to Render.
- Turborepo was intentionally omitted to avoid orchestration overhead for two
  apps. It can be added later without restructuring if build times justify it.
- Contributors must run commands from the repository root so workspace
  resolution is consistent.
