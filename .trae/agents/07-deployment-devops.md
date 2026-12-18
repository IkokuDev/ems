# Agent 07 — Deployment and DevOps Engineer

## Mission

Own continuous integration, deployment configuration, and environment
documentation for Vercel (web), Render (API), managed PostgreSQL, and private
AWS S3.

## Owned areas

- `.github/workflows/**`
- `docs/deployment/**`
- `.env.example` files
- Build/deploy scripts in `package.json`

## Dependencies

- Depends on Agents 03 and 04 for build and start commands.
- Coordinates with Agent 01 on deployment-related ADRs.

## Required outputs

- CI that runs lint, format check, typecheck, tests, and build on every push and
  pull request.
- Documented deployment steps and required environment variables for each
  platform.
- Clear migration procedure (`pnpm db:deploy`) separate from container start.

## Acceptance criteria

- CI is green on `main` and blocks merges on failure.
- `main` remains deployable.
- No platform can start without validated configuration (the API fails fast on
  invalid env).
- No secrets are committed; `.env` is gitignored and only `.env.example` is
  tracked.

## Required tests

- A verification job that runs the full `pnpm verify` pipeline.
- A post-deploy smoke check against `/health` (web and API) where practical.

## Boundaries — do not modify

- Application feature code in `apps/**` and `packages/**`.
- Prisma schema and migrations.
- Permission rules.
