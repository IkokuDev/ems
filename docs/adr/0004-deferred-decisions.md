# ADR 0004 — Deferred decisions

- **Status:** Open
- **Date:** 2026-12-18

This record tracks decisions that are intentionally deferred until the phase
that needs them, so implementers know they are not yet settled.

## Authentication provider (needed by Phase 2)

Candidates: Auth.js (NextAuth) with credentials + JWT sessions, a managed
identity provider, or a custom implementation.

Constraints that any choice must satisfy:

- Secure sessions, session revocation, and password reset or passwordless flows.
- Multi-factor authentication readiness.
- Identity stays separate from application-level authorisation.
- Organisation membership is modelled in our own database, not delegated.

Recommended default: Auth.js with credentials and JWT sessions, with all
organisation authorisation remaining in the Fastify API.

## Managed PostgreSQL host (needed by deployment)

Candidates: Render PostgreSQL, Neon, or another managed provider. The choice
affects connection strings, pooling, and backups. It does not affect the Prisma
schema.

## AWS S3 region and bucket topology (needed by Phase 4)

The README example uses `eu-west-1`. Confirm the production region and whether
separate buckets or prefixes are used per environment.

## Node.js runtime version (resolved at bootstrap)

Local development uses the installed Node version; CI and Render should pin to
Node 22 LTS via `.nvmrc` for stability.
