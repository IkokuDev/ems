# Deploying the web application to Vercel

The Next.js application (`apps/web`) deploys to Vercel. The API deploys
separately to Render (see [render.md](render.md)).

## Project settings

Because this is a monorepo, set the Vercel project root to the web app.

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root directory | `apps/web` |
| Install command | `cd ../.. && pnpm install --frozen-lockfile` |
| Build command | `cd ../.. && pnpm --filter @ems/web build` |
| Output directory | `apps/web/.next` (default) |
| Node.js version | 22.x |

Vercel detects pnpm via `packageManager` in the root `package.json`. If the
install command needs the workspace root, use the commands above so `packages/*`
resolve correctly.

## Environment variables

Set these in **Project → Settings → Environment Variables**. Use separate values
for Preview and Production.

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public URL of the web deployment. |
| `NEXT_PUBLIC_API_URL` | Public URL of the Render API. |
| `NEXT_PUBLIC_APP_MODE` | `presentation` for the demo, `live` for production. |
| `NODE_ENV` | Managed by Vercel; do not override. |

Do **not** put API secrets, `DATABASE_URL`, `AUTH_SECRET`, or AWS credentials in
the web project. The web app only receives `NEXT_PUBLIC_*` values.

## Continuous updates from GitHub

1. Connect the GitHub repository to the Vercel project.
2. Production branch: `main`.
3. Every push to `main` creates a production deployment; pull requests create
   preview deployments.

## Health check

`GET /api/health` returns `{ "status": "ok", "service": "ems-web" }` and can be
used as an uptime check target.

## Presentation mode

With `NEXT_PUBLIC_APP_MODE=presentation`, the app renders safe fictional demo
data and shows a visible "Presentation mode" banner. No production credentials
are required. See [ADR 0003](../adr/0003-presentation-mode-and-demo-data.md).
