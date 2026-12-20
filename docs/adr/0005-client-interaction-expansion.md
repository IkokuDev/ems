# ADR 0005 — Client-interaction expansion

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

The platform today starts the client relationship *after* a stakeholder
relationship exists and portal access has been granted. The real developer–client
relationship begins earlier — enquiry, site visit, reservation, contract,
payment, construction, inspection, handover — and continues afterwards through
defects, after-sales, and estate operations.

This expansion extends the existing application to cover that full lifecycle.
The central rule is **preserve the existing internal operating system and extend
the client side around it.** The client experience remains a secure projection of
organisation-owned records; it is not a second product or a second database.

The baseline (Phase 0) was verified: 30 models, 34 enums, 15 migrations, 23 API
route modules, 24 permissions across 7 roles, 90 audit actions across 27 entity
types, and a green `pnpm lint`, `pnpm format:check`, and `pnpm typecheck`.

## Decisions

### 1. Preserve and extend

Nothing existing is replaced. Existing models, routes, permissions, portal
projection rules, payment arithmetic, inspection/snagging/handover invariants,
audit semantics, demo authentication, and the presentation/live split are kept
as they are. New capability is added *around* them through additive models,
additive migrations, and additive API routes.

### 2. Lifecycle is relationship-scoped, never person-scoped

A person may be an owner on one project, a prospect on another, and an investor
on a third. There is therefore no global "client status" on a person. The new
`ClientLifecycle` record attaches to the existing `Stakeholder` relationship
(which already carries `organisationId`, `projectId`, and an optional `unitId`)
and describes the current stage of *that* relationship. Stakeholder identity and
the portal-access grant are unchanged.

### 3. Lifecycle stages and validated transitions

A single `ClientLifecycleStage` enum covers the full journey — `LEAD`,
`QUALIFIED`, `SITE_VISIT_PLANNED`, `SITE_VISITED`, `PROPOSAL_SENT`, `RESERVED`,
`ALLOCATED`, `CONTRACT_PENDING`, `CONTRACTED`, `IN_PROGRESS`,
`READY_FOR_INSPECTION`, `INSPECTION_IN_PROGRESS`, `READY_FOR_HANDOVER`,
`HANDED_OVER`, `DEFECTS_PERIOD`, `ACTIVE_OWNER`, `RESIDENT`, `CLOSED`,
`CANCELLED`. Transitions are validated in `@ems/domain`; the browser can never
set an arbitrary stage. Every change appends a `ClientStageHistory` row
(previous stage, new stage, actor, reason, related project/unit/contract,
visibility, and the audit event reference).

### 4. Additive models, in dependency order

Phase 1 adds `ClientLifecycle`, `ClientStageHistory`, `ClientAction`,
`ClientCommunication`, `ClientNotification`, `DocumentRequest`, and
`ClientDecision`. Later phases add `SiteVisit`, `Reservation`, `Allocation`,
`TransactionDocument` (Phase 2/3) and the defects/operations models (Phase 5/6).
Every tenant-owned model is scoped to an organisation directly or through a
securely enforced chain, and every relationship preserves organisation, project,
unit/plot where relevant, stakeholder relationship, actor, timestamps, and
visibility.

### 5. Additive migrations and safe backfill

Migrations are strictly additive. A backfill creates a `ClientLifecycle` for
each existing stakeholder that has none, assigning a sensible initial stage from
current data (a stakeholder with granted portal access starts at `CONTRACTED`;
otherwise `LEAD`). The backfill is idempotent and does not change any existing
portal output. Existing seeded records continue to work; no database reset is
performed in a shared environment.

### 6. Permission reconciliation — clients are not widened

The client continues to reach every client-side surface through the existing
`portal:read` capability, scoped server-side to the caller's own granted
relationship. The `CLIENT` role is unchanged (`portal:read` only). New, narrow
**staff-side** permissions are added so internal responsibilities can be
separated without exposing the organisation-wide registers to a client:

`client_lifecycle:read` / `client_lifecycle:manage`,
`client_communication:read` / `client_communication:manage` /
`client_communication:approve` / `client_communication:share`,
`client_action:read` / `client_action:manage`,
`document_request:read` / `document_request:manage`,
`client_decision:read` / `client_decision:manage`.

They follow the existing `client:read` / `client:manage` distribution: granted to
`OWNER`, `ADMIN`, and `MANAGER`; withheld from `MEMBER`, `VIEWER`, `CONTRACTOR`,
and `CLIENT`, exactly as the client register is today. Client-performed actions
(completing an action, submitting a requested document, responding to a decision)
are exercised through the portal projection under `portal:read` and are always
resolved against the caller's own relationship.

### 7. Communications are drafted, approved, then shared

`ClientCommunication` carries a `DRAFT → IN_REVIEW → APPROVED → SHARED` path with
`REVOKED` for withdrawal. Only a `SHARED` communication with client visibility
appears in the portal; a draft or internal note never does. Delay notices are a
communication category that carries structured commitment dates
(`originalCommitmentDate`, `revisedCommitmentDate`, a reason category, and an
approver) and a `supersedesCommunicationId` link, so a revised date is a new
record and a previous date is never silently overwritten.

### 8. Reuse, not duplication

The payment experience reuses the existing `clientPaymentLedger` /
`summarisePaymentPlan` arithmetic. Progress uses the existing site updates,
reports, and milestones. Issues use the existing `ClientIssue` record. Document
requests and decisions reference the existing `Document` and `Variation` models
rather than re-modelling them. No payment gateway is added.

### 9. Routes are unversioned

New API routes follow the repository's existing unversioned, root-level
convention (for example `/client-lifecycles`, not `/api/v1/client-lifecycles`),
because that is what every existing route module uses and consistency matters
more than the version prefix suggested in the brief.

## Consequences

- The internal operating system is untouched; the client side grows around it.
- The portal becomes action-oriented (overview, action centre, approved timeline,
  documents, payments, decisions) without weakening any existing projection rule.
- Notification records and read/unread state exist from Phase 1; external email,
  SMS, or push delivery is deferred and can be added without changing the client
  event model.
- Presentation mode gains a fictional end-to-end client journey; live mode keeps
  its separation.

## Out of scope (documented, not built)

Email/SMS/WhatsApp delivery, payment gateways, a full CRM, a full accounting
system, a public property marketplace, production authentication changes, and a
full facility-management module. These are deliberately deferred.
