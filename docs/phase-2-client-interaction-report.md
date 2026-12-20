# Phase 2 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **Phases 1 and 2 are implemented; Phases 3–7 are not.** This report covers **Phase 2 ("enquiry, site visit, reservation, and allocation")** and is written after the Phase 1 report (`docs/phase-1-client-interaction-report.md`). Details required by Phases 3–7 are **not** implemented and are marked as such below, per the instruction *"Do not describe the work as complete if any required phase is missing."*

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main` (working tree; nothing committed — see item 16)
- Date: 2026-12-20

---

## 1. Summary of the expansion

Phase 2 extends the client-interaction layer **around** the existing internal operating system without altering it. On top of the Phase-1 lifecycle that now anchors a client *within a project*, Phase 2 adds the **pre-purchase sales pipeline**:

- a **client enquiry / prospect** record with qualification fields (client type, intended use, budget, buyer profile, source) and a next-action / follow-up;
- a **site visit** record supporting both **physical** and **virtual** visits (virtual visits carry a meeting link), scheduled, completed, cancelled, or no-show;
- a **reservation** record with an **expiry date**, deposit amount, approved price, refund status, and **unit-conflict protection** — a clashing active reservation is rejected unless an **authorised override** is supplied and attributed;
- an **allocation** record, deliberately **distinguishable from a reservation** (it records whether it followed a `reservationId` or was made directly), issued and accepted with its own letter;
- a **transaction document** checklist spanning the reservation→allocation→contract paperwork;
- the internal **Client Relations** view gains an enquiry/visit/reservation/allocation/paperwork workspace, and the client **portal** gains a "Your reservation", "Your allocation", and "Paperwork" surface.

All visibility is decided by one authority (the API): reservations, allocations, and transaction documents reach the portal only when `clientVisible` and no longer `DRAFT`.

Not started: the transaction workspace/decisions refinement, inspections/handover participation, defects/after-sales, estate-ops foundation, and the full presentation-mode journey (see items 13–14).

## 2. Existing features preserved

- The Phase-1 client-engagement layer (lifecycle, actions, communications, document requests, decisions, notifications) and every pre-existing internal workflow (projects, structure, schedule, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, handover) are **untouched** and still pass their suites.
- The `CLIENT` **role still has exactly `["portal:read"]`** and no new capability. No existing role was weakened.
- Existing portal filters are the single authority for what a client sees; the new Phase-2 portal variants (`listReservationsForPortal`, `listAllocationsForPortal`, `listTransactionDocumentsForPortal`) follow the same `deletedAt: null, clientVisible: true, status: { not: "DRAFT" }` rule, so drafts/internal rows never reach the projection.
- **Existing unit and project screens remain functional** (spec acceptance criterion): the structure and project screens are unchanged; reservations/allocations reference units without mutating their shape.
- Existing portal projection security (tenant scoping, 404 for foreign/unlinked projects, credentials issued only for approved+shared documents) is intact.

## 3. New client-facing features

- **Your reservation** — the client sees the reserved unit, the reserved and expiry dates, a status badge, and a three-column summary of the reservation amount, the approved price, and the refund status. An **expiry notice** is shown when the reservation has expired, and a cancellation note is shown when cancelled. Empty state: *"You do not have a reservation shared with you at the moment."*
- **Your allocation** — the client sees the allocated unit, allocation date, issue date, and status, with any notes. Empty state: *"No unit has been allocated to you yet."*
- **Paperwork** — a transaction checklist with a progress line (*"N of M settled"*), a progress bar when documents exist, and a per-document table (Document / Type / Due / Status). Empty state: *"No transaction documents have been shared with you yet."*
- All of the above are only rendered where the domain permits; drafts and internal-only rows are filtered out upstream by the API projection, so no client control can surface them.

## 4. New internal staff features

The internal **Client Relations** page (`/projects/[projectId]/client-relations`) now offers, per stakeholder, five new sections plus a statistics row:

- **Enquiries** — create a prospect with qualification fields and a next action; progress it through the qualifying pipeline (`NEW → QUALIFYING → QUALIFIED → CONVERTED / LOST / ARCHIVED`).
- **Site visits** — schedule a **physical** or **virtual** visit (virtual visits take a meeting link), then complete, cancel, or mark no-show.
- **Reservations** — reserve a unit/plot with an expiry date, deposit amount, approved price, and refund status; activate / expire / cancel / convert. A **clashing active reservation** for the same unit is rejected unless an authorised override is provided, which is recorded with the overriding user.
- **Allocations** — allocate a unit/plot, optionally following a reservation, and issue / accept / cancel; the record makes clear it is distinct from a reservation.
- **Transaction documents** — maintain the paperwork checklist (13 document types, 7 statuses) with an approved/outstanding summary.

## 5. New API routes

Registered (unversioned, matching the existing style) in `apps/api/src/app.ts` — **35 endpoints across 5 new route modules** (7 each), plus an extended portal project view:

- `client-enquiries.ts` — list (org-wide and per-project), create, get, patch, change status, delete.
- `site-visits.ts` — list (org-wide and per-project), create, get, patch, change status, delete.
- `reservations.ts` — list (org-wide and per-project), create, get, patch, change status, delete.
- `allocations.ts` — list (org-wide and per-project), create, get, patch, change status, delete.
- `transaction-documents.ts` — list (org-wide and per-project), create, get, patch, change status, delete.
- `portal.ts` (extended) — the project view now also returns `reservations`, `allocations`, `transactionDocuments`, and `transactionChecklist`.

All follow the established contract: Zod → `400 validation_error`; `DomainRuleError` → `422 domain_rule_violation`; cross-reference → `422 invalid_reference`; `P2002` → `409 conflict`; `P2025` → `404`; responses echo `requestId`.

## 6. New database models and migrations

- Migration: `packages/db/prisma/migrations/20261220160000_phase2_enquiry_visit_reservation_allocation/migration.sql` (applied; `prisma migrate status` → *"17 migrations found… Database schema is up to date!"*).
- Models added (5, the Phase-2 subset of the spec's additive set): `ClientEnquiry`, `SiteVisit`, `Reservation`, `Allocation`, `TransactionDocument`.
- New enums (12): enquiry source/client type/intended use/profile/status, site-visit type/status, reservation status, refund status, allocation status, transaction-document type/status.
- Additive only: no existing table/column changed destructively.
- Repositories added (5): `client-enquiries`, `site-visits`, `reservations`, `allocations`, `transaction-documents` (all re-exported by `repositories/index.ts`), each with staff reads plus portlet-safe reads.

## 7. Permission changes

- 10 new capabilities added: `enquiry:read/manage`, `site_visit:read/manage`, `reservation:read/manage`, `allocation:read/manage`, `transaction_document:read/manage` — **46 permissions total**.
- `MANAGER` gains the Phase-2 capabilities; `OWNER`/`ADMIN` inherit per the existing model; `MEMBER`, `VIEWER`, `CONTRACTOR` unchanged (the Phase-2 reads are deliberately **not** granted to `MEMBER`).
- **`CLIENT` remains exactly `["portal:read"]`.** No role was weakened. `packages/domain/src/permissions.test.ts` was updated accordingly.
- Permissions are enforced server-side on every route (UI hiding is never a guard).

## 8. Audit-event changes

`packages/domain/src/audit.ts` extended with the Phase-2 action keys and entity types so every Phase-2 mutation is recorded on the append-only audit trail (actor-resolved):

- Actions: `enquiryCreated/Updated/Converted`, `siteVisitCreated/Updated/Scheduled/Completed/Cancelled`, `reservationCreated/Updated/Activated/Cancelled/Converted/OverrideApplied`, `allocationCreated/Updated/Issued/Accepted/Cancelled`, `transactionDocumentCreated/Updated/StatusChanged/Deleted`.
- Entity types: `clientEnquiry`, `siteVisit`, `reservation`, `allocation`, `transactionDocument`.

## 9. Storage changes

**None in Phase 2.** Reservation and allocation documents are represented by references to the existing document workflow (e.g. an allocation's `allocationLetterDocumentId`); no new S3 objects, buckets, or signed-URL behaviour were introduced. S3 remains private-key presigning as before.

## 10. Demo / presentation changes

- `packages/db/prisma/seed.ts` extended with a fictional **Phase-2 transactions** dataset and an idempotent `seedTransactions(...)` deleting and re-creating `transactionDocument → allocation → reservation → siteVisit → clientEnquiry` in FK-safe order:
  - **marine-drive-estate** — 3 enquiries, 2 site visits, 2 reservations, 2 allocations, 5 transaction documents.
  - A **local off-plan buyer (Grace)** with a `CONVERTED` enquiry, a completed **physical** visit, an `ACTIVE` client-visible reservation on unit A-01, and an `ISSUED` client-visible allocation.
  - A **diaspora buyer (Chinedu)** with a `QUALIFYING` enquiry and a **virtual** `SCHEDULED` visit carrying a meeting link.
  - An **institutional** `NEW` enquiry (Bright Future Schools).
  - A **draft, non-client-visible** reservation + allocation (Fatima) so a reviewer can confirm they are **absent** from the portal.
  - Five transaction documents, including a `clientVisible: false` internal row that must not reach the portal.
- Seed run output ends with: *"Transactions: 3 enquiries, 2 site visits, 2 reservations, 2 allocations, and 5 transaction documents."*
- Presentation mode (`NEXT_PUBLIC_APP_MODE`) is **not yet** extended with the 12-step fictional client journey — that is later/§15 work (see item 14).

## 11. Tests added

- **Domain (Vitest):** 5 new test files — `enquiry.test.ts`, `site-visit.test.ts`, `reservation.test.ts`, `allocation.test.ts`, `transaction-document.test.ts`. Full domain suite: **31 files / 322 tests, all passing.**
- **API (Vitest integration):** new `apps/api/test/phase2-enquiry-visit-reservation-allocation.test.ts` (**34 tests**) covering the enquiry pipeline, physical/virtual visits, reservation expiry, **conflict prevention and authorised override**, allocation-distinct-from-reservation, transaction documents, client portal visibility, tenant isolation, and permission denial. Notable cases: *"allows the clash only with an authorised override and records who authorised it"*, *"shows the client their visible reservation but hides internal and draft ones"*, *"shows the client an accepted allocation and hides a draft one"*, *"shows the client their checklist and hides the internal row"*. API suite total: **19 files / 311 tests**.
- **Web tests:** **none added** — the §17 web-test list and E2E client-journey tests remain outstanding.

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm format:check` | ✅ "All matched files use Prettier code style!" (after `pnpm format` fixed 17 files) |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm typecheck` | ✅ pass — 7 packages |
| `pnpm test` (root = domain + api) | ✅ domain 31 files / 322 tests pass; ⚠️ API 18 files / 310 tests pass, **1 failure** (see note) |
| `pnpm build` | ✅ `@ems/api` tsup build success; `@ems/web` `next build` success (26 routes incl. `/projects/[projectId]/client-relations` and `/portal`) |
| `prisma migrate status` | ✅ "17 migrations found… Database schema is up to date!" |
| `pnpm --filter @ems/db seed` | ✅ applies cleanly; logs the Phase-2 "Transactions: …" line |

**Note on the full API run.** The full `pnpm test` run reported `1 failed | 18 passed (19)` files, `310 passed | 1 failed (311)` tests. The single failure was `test/phase3.test.ts > buildings, units, and assets > builds a phase, a building, a unit, and an asset`, with `TestTimeoutError: Test timed out in 30000ms` (the run took 2511.79s against the managed Neon database, which was intermittently slow/unreachable this session — a pre-existing environment/latency issue, not a Phase-2 regression). The **Phase-2 suite passed in full**, and re-running exactly that one test in isolation passed in **24.2s** (under the 30s timeout), confirming it is a latency flake. This is documented rather than silently ignored, per §23.

## 13. Known limitations

- **Phases 3–7 are not implemented.** Missing: the transaction workspace/decisions refinement, inspections/handover participation, defects/after-sales, the estate-ops foundation, and the full presentation journey.
- No web/UI or end-to-end tests yet (§17 web-test list unimplemented).
- No external notification delivery (records only). No email/SMS.
- Presentation mode does not yet show the 12-step fictional client journey.
- The portal exposes reservation/allocation/paperwork **status** but the client cannot yet act on them (no reserve/accept/upload flows) — those belong to Phases 3+.

## 14. Production-readiness items still outside this scope

- Provisioning private S3 (Phase 2 added no storage) and wiring real storage credentials.
- Vercel (web) + Render/other (API) deployment, environment/secret management, `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, cold-start handling beyond the existing retry extension.
- Email/SMS/notification delivery channel.
- The full §17 E2E client-journey suite and the §15 presentation journey.
- Phases 3–7 feature build-out.

## 15. Deployment notes

- Routes are **unversioned** root-level paths (matching the existing style; the user chose "Match existing").
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply the migration with `pnpm db:deploy` in non-interactive environments; the new schema is additive.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.
- The workspace requires `pnpm install` (which runs `prisma generate` via `postinstall`).

## 16. Commit hashes and branch status

- `main` is at **`ad6e1f5`** (*fix: add DB retry and update demo sign-in error message*), tracking `origin/main`.
- **All Phase-1 and Phase-2 work is currently uncommitted** in the working tree (**17 modified files**, **55 untracked paths** — see `git status`). Per the standing instruction, the developer commits and pushes; the agent did **not** commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.
- Stale branches remain: `chore/phase-0-foundation`, `feature/presentation-experience`.

---

### Phase status

| Phase | Status |
| --- | --- |
| 0 — reconnaissance | ✅ done (report delivered, approved) |
| 1 — client lifecycle, actions, communication | ✅ **complete** (`docs/phase-1-client-interaction-report.md`) |
| 2 — enquiry, site visit, reservation, allocation | ✅ **complete** (this report) |
| 3+ — transaction workspace, inspections/handover, defects/after-sales, estate-ops, presentation journey | ⛔ **not started** |
