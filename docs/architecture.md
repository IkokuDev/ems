# Architecture

A short guide to the boundaries in this repository. The product brief in
`README.md` remains the source of truth for product intent.

## Services

| Surface | Location | Responsibilities |
| --- | --- | --- |
| Web | `apps/web` | Presentation, dashboards, client portal UI. Consumes the API. |
| API | `apps/api` | Domain operations, validation, authorisation, database, S3, audit. |

The API owns domain behaviour. The web application must not contain the only
copy of a permission rule, and must not talk to the database or S3 directly.

## Shared packages

| Package | Purpose |
| --- | --- |
| `@ems/config` | Shared tsconfig presets and Zod environment schemas. |
| `@ems/domain` | Framework-agnostic domain logic: permission catalogue, tenancy guards. |
| `@ems/db` | Prisma schema, generated client, migrations, seed. |
| `@ems/storage` | Server-only S3 client and presigned URL helpers. |
| `@ems/ui` | Shared React design-system components (Tailwind classes). |

## Separation of concerns

1. **UI and presentation** — `apps/web`, `packages/ui`.
2. **API routes** — `apps/api/src/routes`.
3. **Domain services** — `packages/domain` plus `apps/api/src/services`.
4. **Database repositories** — `packages/db` plus repository modules.
5. **Storage services** — `packages/storage`.
6. **Permission checks** — `packages/domain/permissions`, enforced in the API.
7. **Validation** — Zod schemas at every external boundary.
8. **Audit events** — written by the API on important changes.

## Multi-tenancy

- Organisation is the tenant boundary; every tenant-owned record is scoped to
  an `organisationId`.
- Requested organisation ids are validated against the caller's memberships.
- Identifiers are opaque (`cuid`).
- See [ADR 0002](adr/0002-multi-tenancy-and-authorization.md).

## Environment and deployment

- Web deploys to Vercel; API deploys to Render; PostgreSQL is managed; S3
  buckets are private. See `docs/deployment/`.
- Secrets live only in environment variables or secret managers, never in Git.

## Quality gates

Run from the repository root:

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
```

Or `pnpm verify` to run them together.
