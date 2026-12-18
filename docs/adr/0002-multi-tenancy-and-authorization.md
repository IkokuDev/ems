# ADR 0002 — Multi-tenancy and server-side authorisation

- **Status:** Accepted
- **Date:** 2026-12-18
- **Phase:** 0 (foundational), enforced through all later phases

## Context

The platform serves multiple estate development organisations. It contains
sensitive identity, contractual, financial, and property information. A single
tenant-isolation failure is a critical incident.

Clients and stakeholders must see a controlled projection of the organisation's
records — not a separate marketplace dataset.

## Decision

1. **Organisation is the tenant boundary.** Every tenant-owned record is scoped
   to an `organisationId`, directly or through a securely enforced relationship.
2. **The Fastify API is the authority.** Domain operations, validation,
   authorisation, database access, storage access, and audit events all live in
   `apps/api`. The Next.js app consumes documented API contracts and never holds
   the only copy of a permission rule.
3. **Never trust browser-supplied organisation ids.** Requested organisation ids
   are validated against the caller's memberships (`resolveMembership`) before
   any query runs.
4. **Permission checks are server-side.** UI hiding is a convenience, never a
   guard.
5. **Separate concerns explicitly:** UI, API routes, domain services, database
   repositories, storage services, permission checks, validation, and audit
   events.
6. **Opaque identifiers** (`cuid`) are used for primary keys.
7. **Audit events are append-only** and record create, update, delete, approval,
   sharing, and permission changes.
8. **Cross-organisation access must be proven impossible by tests.**

## Consequences

- `packages/domain` owns the permission catalogue and tenancy guards, and is
  covered by unit tests.
- Every future repository function must accept the resolved organisation
  context rather than trusting a parameter.
- Feature branches must not weaken these rules; the Security and Multi-Tenancy
  Reviewer agent gates merges that touch authz or tenancy.
- Authentication (identity) is deliberately separate from authorisation
  (access). The authentication provider choice is deferred (see ADR 0004).
