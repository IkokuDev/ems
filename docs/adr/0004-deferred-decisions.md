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

## AWS S3 region and bucket topology (needed by Phase 4) — OPEN

The README example uses `eu-west-1`. Confirm the production region and whether
separate buckets or prefixes are used per environment. The Agent Toolkit
sign-in for the AWS CLI did not complete, so the bucket and region are still
unsettled. Working assumption pending confirmation: region `eu-north-1`.

**Consequence — the documents and approvals slice is parked.** Phase 3 slice 5
(documents and approvals) needs object storage for file bytes, so it has been
explicitly postponed until S3 access is configured. Everything it depends on is
already in place — the storage package builds tenant-prefixed keys, presigned
upload/download URLs, and validation, and gates on `isStorageConfigured()`. When
S3 is ready the remaining work is only the two presign routes plus the document
register that hangs off them; nothing built since needs to be reworked. Phase 4
financial slices are deliberately database-only and are proceeding in the
meantime.

**Consequence — Phase 5 "shared documents" stays parked too.** Phase 5 turns the
platform outward for the client portal. Slices 1–5 (the stakeholder register,
the portal projection, the client payment ledger, questions and issues, and
inspections and handover) are all database-only and are complete on both the API
and web. The one client-facing surface that needs object storage — sharing
documents into the portal — remains parked behind `isStorageConfigured()` for the
same reason, and is the outstanding S3-dependent slice to pick up once the bucket
and region are confirmed.

**Reminder due to the user.** They asked to be reminded to supply the S3 bucket
and region details at the next checkpoint, at which point the parked
storage-dependent slices (Phase 3 slice 5 documents/approvals, Phase 5 shared
documents) can be finished and the app run end to end.

## Node.js runtime version (resolved at bootstrap)

Local development uses the installed Node version; CI and Render should pin to
Node 22 LTS via `.nvmrc` for stability.
