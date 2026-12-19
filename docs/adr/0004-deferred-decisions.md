# ADR 0004 — Deferred decisions

- **Status:** Partly resolved
- **Date:** 2026-12-18

This record tracks decisions that are intentionally deferred until the phase
that needs them, so implementers know they are not yet settled. Items that have
since been decided record the decision that was taken.

## Authentication provider (Phase 2) — RESOLVED

**Decision.** Auth.js (NextAuth v5) with a credentials provider and JWT sessions
in the web application, paired with the Fastify API issuing and verifying its
own tokens. Organisational authorisation stays entirely in the API.

Implemented shape:

- The API issues HS256 JSON Web Tokens signed with `AUTH_SECRET` (`jose`), TTL
  12 hours, issuer `ems-api`, audience `ems-web`, `sub` = user id. This token is
  the API's only session concept: it is verified on every protected request, and
  the API never trusts a browser-supplied identity.
- The web application's Auth.js credentials provider signs in against
  `POST /auth/login`, keeps the API token inside the encrypted JWT session
  cookie (encrypted with the same `AUTH_SECRET`), and forwards it to the API as
  a bearer token. Both services therefore share one `AUTH_SECRET`.
- Passwords are hashed with Node's built-in `scrypt`, stored self-describing as
  `scrypt$N$r$p$saltB64$hashB64`. No third-party password library.
- Invitations are one-time tokens: 32 random bytes, base64url encoded; only the
  SHA-256 hash is persisted; 14-day expiry; the raw token is returned once and
  never again.

Constraints the choice satisfies: secure sessions, identity kept separate from
application-level authorisation, and organisation membership modelled in our own
database rather than delegated. Access is re-evaluated from membership on every
request.

## Password reset and multi-factor authentication — DEFERRED

Still open. Both are required before handling real customer data but neither
blocks the current phases. The credentials provider already isolates this: adding
a reset flow or a second-factor step does not change the API token contract.

## Managed PostgreSQL host — RESOLVED

**Decision.** Neon. The Prisma schema is host-agnostic; the pooled/direct split
is configured through `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. See
[docs/deployment/database.md](../deployment/database.md).

## AWS S3 region and bucket topology (needed by Phase 4) — RESOLVED

**Decision.** Object storage is a private AWS S3 bucket, provisioned per
environment. The region and bucket name are not baked into the code: they are
supplied to the API through environment variables — `AWS_REGION`,
`AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, with optional
`endpoint` / `forcePathStyle` for an S3-compatible store in local development
(see [docs/deployment/s3.md](../deployment/s3.md)). One bucket per environment
with tenant-prefixed keys (`org/{organisationId}/{scope}/{id}-{name}`) rather
than a bucket per tenant.

The storage package reads those variables only; it never embeds credentials, and
everything it exposes is gated on `isStorageConfigured()`. The API's
`requireStorage` returns `503 storage_unavailable` when a bucket is not yet
configured, so document metadata, versions, and approvals remain fully usable
without object storage and only the URL-signing routes report storage
unavailable.

**Implemented.** The former storage-dependent slices are now built. The Phase 3
slice 5 document register (documents, numbered versions, and recorded approvals,
with links to projects, phases, units, tasks, and stakeholders) and the Phase 5
client-portal "shared documents" surface are both complete on the API and web,
alongside the presigned upload and download routes.

**Enabling it per environment.** Supply the four variables in
the API's `apps/api/.env.local` (local) and as secret environment variables in
the hosting platform (production). No code change is required to switch from an
unconfigured to a configured bucket.

## Node.js runtime version (resolved at bootstrap)

Local development uses the installed Node version; CI and Render should pin to
Node 22 LTS via `.nvmrc` for stability.
