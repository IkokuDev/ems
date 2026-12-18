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
| `AUTH_SECRET` | Live mode only. Must match the API's `AUTH_SECRET`: it encrypts the Auth.js session cookie and the API verifies the same token. |
| `NODE_ENV` | Managed by Vercel; do not override. |

In `presentation` mode the app renders demo data and needs no secret. In `live`
mode `AUTH_SECRET` is required and must equal the API's value — but nothing else
crosses over: the web project must **never** receive `DATABASE_URL`, AWS
credentials, or any other API secret. The web app only ever talks to the API over
HTTP.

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
