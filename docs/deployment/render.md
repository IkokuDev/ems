# Deploying the API to Render

The Fastify API (`apps/api`) deploys to Render as a Web Service. PostgreSQL is a
managed instance (see [database.md](database.md)).

## Web Service settings

| Setting | Value |
| --- | --- |
| Environment | Node |
| Root directory | repository root |
| Build command | `pnpm install --frozen-lockfile && pnpm db:generate && pnpm --filter @ems/api build` |
| Start command | `node apps/api/dist/index.js` |
| Health check path | `/health` |
| Node version | 22.x |

`pnpm db:generate` must run during the build because `@prisma/client` is
external to the API bundle and its generated client is required at runtime.

## Environment variables

| Variable | Notes |
| --- | --- |
| `NODE_ENV` | `production`. |
| `API_HOST` | `0.0.0.0`. |
| `API_PORT` | Render injects `PORT`; map it, or set `API_PORT` to the injected value. |
| `API_CORS_ORIGINS` | Comma-separated list of allowed web origins (the Vercel URL). |
| `LOG_LEVEL` | `info`. |
| `DATABASE_URL` | Neon **pooled** connection string, injected at runtime (with TLS as required). |
| `DATABASE_URL_UNPOOLED` | Neon **direct** connection string; Prisma Migrate uses it through `directUrl`, so the pre-deploy step needs it too. |
| `AUTH_SECRET` | Long random secret; unique per environment. |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET` | Private bucket credentials. |

Secrets must be set in the Render dashboard (or a secret manager), never
committed. Use Render's secret environment variables for credentials.

> **Port note:** Render sets `PORT`. Either configure the service to use `PORT`
> or set `API_PORT` to the same value.

## Migrations

Run migrations as a release step, not at container start:

```bash
pnpm db:deploy      # prisma migrate deploy
```

Add this to a Render pre-deploy command or a one-off job so schema changes are
applied before traffic shifts to the new revision.

## Health checks

- `GET /health` — liveness; used by Render's health check.
- `GET /health/ready` — readiness; verifies database connectivity and returns
  `503` when the database is unreachable.

## CORS

Set `API_CORS_ORIGINS` to the exact web origins. Do not use `*` with
credentials enabled.
