# Managed PostgreSQL (Neon)

The API uses PostgreSQL via Prisma, provisioned on [Neon](https://neon.com) —
Postgres with branching, scale-to-zero, and instant restore. The schema does not
depend on a specific host; Neon is the provisioned default (see
[ADR 0004](../adr/0004-deferred-decisions.md)).

## Provisioned environment

| Item | Value |
| --- | --- |
| Project | `EMS` (`purple-leaf-73118846`) |
| Organisation | `org-soft-firefly-59777653` |
| Branch | `production` (`br-damp-sound-bduxvheq`) |
| Services | Postgres |
| Policy file | `neon.ts` (Neon infrastructure as code) |

Infrastructure changes go through the Neon CLI, not console clicks:

```bash
neon status            # live config for the linked branch
neon config plan       # dry run against neon.ts
neon deploy            # apply neon.ts, then pull the branch's env into envFiles
neon env pull          # pull env only (e.g. after switching branches)
```

`neon.ts` declares which files the CLI writes the branch's variables into, so
each consumer gets the file it actually reads:

| File | Consumer | Loaded by |
| --- | --- | --- |
| `packages/db/.env` | Prisma CLI (`migrate`, `seed`, `studio`) | Prisma's own `.env` loading |
| `apps/api/.env.local` | Fastify API runtime | `--env-file-if-exists` in `dev`/`start` |

The web application is deliberately not on that list: it is browser-facing and
must never receive database credentials (see [Secrets](#secrets)).

## Connection strings

Neon returns two URLs for the same database and both are used:

| Variable | Connection | Used for |
| --- | --- | --- |
| `DATABASE_URL` | Pooled (hostname contains `-pooler`, PgBouncer in transaction mode) | API query traffic at runtime |
| `DATABASE_URL_UNPOOLED` | Direct | Prisma Migrate, `pg_dump`, anything needing session state |

The Prisma schema wires them together so the right one is chosen per operation:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DATABASE_URL_UNPOOLED")
}
```

Running migrations over the pooled endpoint fails in confusing ways
(`prepared statement "s0" already exists`), so keep `directUrl` pointed at the
direct string rather than swapping `DATABASE_URL`.

## Requirements

- PostgreSQL 15 or later (Neon satisfies this).
- TLS on every connection (`sslmode=require` is already in the Neon URLs).
- Point-in-time recovery: Neon retains history per plan; recovery is a branch
  restore, so no separate dump schedule is required for the MVP.
- One database per environment: use a Neon branch per environment
  (`neon checkout <name> --create`) instead of one branch with several databases.

## Migrations

```bash
pnpm db:migrate      # prisma migrate dev — create and apply a migration
pnpm db:seed         # seed minimal demo data
pnpm db:deploy       # prisma migrate deploy — apply existing migrations only
```

Migration files are committed and reviewed. Environments that must not author
migrations run `pnpm db:deploy` (for example a Render pre-deploy step).

## Reading the database locally

`pnpm db:migrate` and `pnpm db:seed` read `packages/db/.env`; the API reads
`apps/api/.env.local`. Both files are gitignored and are rewritten by
`neon deploy` / `neon env pull` — edit Neon, not the files.

The API exposes readiness as `GET /health/ready`, which runs a `SELECT 1` probe
through the shared Prisma client and returns `503` when the database is
unreachable.

### When a connection fails with P1001

Neon suspends an idle compute and wakes it on the next connection. A request
that arrives during the wake-up can fail with
`P1001: Can't reach database server`. Retry it; if it keeps failing, check the
branch is not suspended over a Free plan quota
(`https://neon.com/docs/introduction/plans.md`).

## Secrets

Only the API needs the database credentials. Set `DATABASE_URL` and
`DATABASE_URL_UNPOOLED` as secret environment variables in the hosting platform
(see [render.md](render.md)); never commit them or expose them to the web
application.
