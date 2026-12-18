# Managed PostgreSQL

The API uses PostgreSQL via Prisma. Any managed provider works; the schema does
not depend on a specific host. Candidates include Render PostgreSQL and Neon
(see [ADR 0004](../adr/0004-deferred-decisions.md)).

## Requirements

- PostgreSQL 15 or later.
- TLS required for remote connections (append the provider's SSL parameters to
  `DATABASE_URL`).
- Automated backups and point-in-time recovery.
- Separate databases per environment (development, staging, production).

## Connection string

```bash
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public&sslmode=require
```

Never commit this value. Configure it as a secret in the deployment platform.

## Local development

Use a local or containerised PostgreSQL and copy `.env.example` to `.env`:

```bash
cp .env.example .env
pnpm db:migrate      # prisma migrate dev (creates and applies migrations)
pnpm db:seed         # seeds minimal demo data
```

Migration files are committed and reviewed. Run `pnpm db:deploy` in
environments that must only apply existing migrations.

## Connection pooling

Serverless web runtimes can exhaust connections. The API runs as a long-lived
Fastify process on Render, so a single Prisma client is appropriate. If a
pooled endpoint is used, keep `connection_limit` modest and document the choice.

## Secrets

Only the API needs `DATABASE_URL`. The web application must never receive it.
