# Phase 6 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **Phases 1, 2, 3, 4, 5, and 6 are implemented; Phase 7 is not.** This report covers **Phase 6 ("estate operations foundation")** and is written after the Phase 5 report (`docs/phase-5-client-interaction-report.md`). Work required by Phase 7 is **not** implemented and is marked as such below, per the instruction *"Do not describe the work as complete if any required phase is missing."*

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main`
- Date: 2026-12-21

---

## 1. Summary of the expansion

Phase 6 lays the **minimum foundation** for future estate operations, exactly as the spec directs ("Implement only the minimum foundation required for future operations… Do not attempt a complete facility-management product"). It adds six additive building blocks — a **shared estate asset** model, a **service-request** model that targets either a private unit or a shared asset, a **resident/owner relationship extension**, an **estate announcement** record, a **service-charge statement** placeholder/read model, and a **management-transfer checklist** — plus the staff dashboard, client-portal views, API routes, permissions, audit vocabulary, demo data, and tests to exercise them.

It extends the client-interaction layer **around** the existing internal operating system without altering it: projects, structure, schedules, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, snags, handover, and every Phase-1–5 client feature still run exactly as before.

What Phase 6 adds on top of Phases 1–5:

- **Shared estate assets** — an `EstateAsset` belongs to a project and optionally to a **unit**. An asset with **no unit is shared** (`isSharedEstateAsset`); one carrying a unit is private to that household. Categories: `AMENITY`, `UTILITY`, `ROAD`, `LANDSCAPE`, `SECURITY`, `COMMUNAL_BUILDING`, `DRAINAGE`, `OTHER`. Statuses: `PLANNED`, `ACTIVE`, `MAINTENANCE`, `RETIRED`.
- **Service requests** — a `ServiceRequest` targets **either** a unit **or** a shared estate asset — **never both and never neither** (`assertServiceRequestTarget`). It carries a **category** (`PLUMBING`, `ELECTRICAL`, `COMMON_AREA_REPAIR`, `UTILITIES`, `WASTE`, `SECURITY`, `OTHER`), a **priority** (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), and a lifecycle: `SUBMITTED → ACKNOWLEDGED → IN_PROGRESS → RESOLVED → CLOSED`, with `CANCELLED` reachable from any open state. Each step has its own guard (`assertServiceRequestAcknowledgeable`, `assertServiceRequestResolvable`, `assertServiceRequestCloseable`, `assertServiceRequestCancellable`).
- **Resident/owner relationship extension** — a client raises a request through the portal; it is attached to their own `Stakeholder` relationship and recorded as client-raised. The portal projection filters the caller's own `stakeholderId`, so a client only ever sees their own rows.
- **Estate announcements** — an `EstateAnnouncement` is drafted, published, and archived (`DRAFT → PUBLISHED → ARCHIVED`), with a category (`GENERAL`, `MAINTENANCE`, `UTILITY_OUTAGE`, `SECURITY`, `EVENT`, `FEE`, `OTHER`). Only a **published** notice is visible to residents (`assertEstateAnnouncementPublishable`, `assertEstateAnnouncementArchivable`).
- **Service-charge statements** — a `ServiceChargeStatement` is a **placeholder read model** (period label, amount, currency, due date) with a status lifecycle `DRAFT → ISSUED → PAID`, plus `VOID`. It deliberately does **not** compute charges, apply interest, or reconcile payments (`isServiceChargeOutstanding` = `ISSUED`).
- **Management-transfer checklist** — a `ManagementTransfer` records the handover of responsibility for an estate's shared assets from one party to the next, with a **checklist** of steps. It **cannot complete while any step is outstanding** or the effective date is missing (`assertManagementTransferCompletable`). A completed transfer is **retained**, so the responsibility history is never lost.
- an **internal estate-operations dashboard** (`/projects/[projectId]/estate-operations`) with a shared-asset register, a service-request board with the per-status step controls, an announcements panel, a service-charge panel, and a management-transfer panel with its checklist; and a **client estate section** in the portal (shared facilities, notices, the client's own service requests with raise/cancel controls, and the client's own service-charge statements).

All visibility continues to be decided by one authority (the API). Staff routes are scoped through the owning project (`project: { organisationId, deletedAt: null }`), so another tenant's record is unreachable even if its opaque id is known. Portal reads filter `deletedAt: null` and the caller's own `stakeholderId`, so anything else is a hard **404**, not a UI convention.

## 2. Existing features preserved

- Every pre-existing internal workflow (projects, structure, schedule, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, snags, handover) and every Phase-1–5 client feature are **untouched** and still pass their suites.
- The `CLIENT` **role still has exactly `["portal:read"]`** and no new capability. No existing role was weakened. The two new permissions are internal-only, added to `OWNER`/`ADMIN`/`MANAGER`.
- **No existing project or unit ownership logic is broken** (a Phase-6 acceptance criterion). Estate assets and service requests are new tables; the existing `Asset`, `Unit`, and `Stakeholder` models and their relationships are unchanged.
- **No new billing or facility-management engine is introduced.** Service-charge statements are a read model only; the existing payment-plan and receipt logic is not re-used or altered.
- **No legal or contractual text is generated.** Field names stay descriptive and record facts.

## 3. New client-facing features

The portal estate section (heading "Shared facilities, notices, and service requests") renders:

- **Shared facilities** — a table of the estate's **shared** assets only (facility, category, location, status). Private, household assets are not shown.
- **Notices** — the project's **published** announcements with category, published date, and body.
- **Your service requests** — the client's own requests, each showing its target (a shared facility, or the client's own unit), category, priority, raised date, status badge, and — where recorded — the description and resolution note. Controls are status-driven: an outstanding request (`SUBMITTED`/`ACKNOWLEDGED`) shows a **Cancel** control; a **raise a request** panel lets the client submit a new request against a shared facility or their own unit.
- **Your service-charge statements** — a table of the client's own statements (period, amount, due date, status badge).
- `GET /portal/projects/:projectId` was extended so a single read powers all four panels.

## 4. New internal staff features

The internal **estate-operations** page (`/projects/[projectId]/estate-operations`) adds:

- a **shared-asset register** — create, update, delete; the table shows name, category, location, unit (blank for shared), and a status badge;
- a **service-request board** — create, update, delete, **assign** (to a team member), **acknowledge**, **resolve** (with a resolution note), **close**, and **cancel**; the list shows target, category, priority, assignee, a status badge, and a status roll-up summary line;
- an **announcements panel** — create, update, delete, **publish**, **archive**; the list shows category, status badge, and published date;
- a **service-charge panel** — create, update, delete, **issue**, **pay**, **void**; the list shows period, amount, due date, and a status badge, with a roll-up;
- a **management-transfer panel** — create, update, delete, **start**, **complete**, **cancel**, plus per-item **checklist** updates; the list shows the parties, type, status badge, and a checklist summary.

The per-status controls follow the domain guards: acknowledge on `SUBMITTED`; resolve on `ACKNOWLEDGED`/`IN_PROGRESS`; close on `RESOLVED`; cancel on any open state; publish on `DRAFT`; archive on `PUBLISHED`; issue on `DRAFT`; pay on `ISSUED`; void on anything not `PAID`/`VOID`; complete a transfer only once every step is settled and an effective date is set.

## 5. New API routes

Staff routes added (unversioned, matching the existing style):

- `GET`/`POST /projects/:projectId/estate-assets`, `PATCH /estate-assets/:estateAssetId`, `DELETE /estate-assets/:estateAssetId` — permission `estate:read` / `estate:manage`.
- `GET`/`POST /projects/:projectId/service-requests`, `PATCH /service-requests/:serviceRequestId`, `POST /service-requests/:serviceRequestId/{assign,acknowledge,resolve,close,cancel}`, `DELETE /service-requests/:serviceRequestId` — permission `estate:read` / `estate:manage`; the list returns `{ serviceRequests, summary }`.
- `GET`/`POST /projects/:projectId/estate-announcements`, `PATCH /estate-announcements/:announcementId`, `POST /estate-announcements/:announcementId/{publish,archive}`, `DELETE /estate-announcements/:announcementId` — permission `estate:read` / `estate:manage`.
- `GET`/`POST /projects/:projectId/service-charges`, `PATCH /service-charges/:serviceChargeId`, `POST /service-charges/:serviceChargeId/{issue,pay,void}`, `DELETE /service-charges/:serviceChargeId` — permission `estate:read` / `estate:manage`; the list returns `{ serviceCharges, summary }`.
- `GET`/`POST /projects/:projectId/management-transfers`, `PATCH /management-transfers/:transferId`, `POST /management-transfers/:transferId/{start,complete,cancel}`, `POST /management-transfers/:transferId/items`, `PATCH /management-transfers/:transferId/items/:itemId`, `DELETE /management-transfers/:transferId` — permission `estate:read` / `estate:manage`; the list attaches each transfer's `checklist: summariseManagementTransfer(...)`.

Portal routes added:

- `POST /portal/projects/:projectId/service-requests` (client raises a request against a shared asset or their own unit)
- `POST /portal/projects/:projectId/service-requests/:serviceRequestId/cancel` (client cancels their own outstanding request)

The portal project read (`GET /portal/projects/:projectId`) was extended with `estateAssets`, `serviceRequests: { items, summary }`, `estateAnnouncements`, and `serviceCharges: { items, summary }`.

All follow the established contract: Zod → `400 validation_error`; `DomainRuleError` → `422 domain_rule_violation`; cross-reference → `422 invalid_reference`; non-member assignment → `422 not_a_member`; `P2002` → `409 conflict`; `P2025` → `404`; responses echo `requestId`. The single-target rule is enforced in the domain layer, so a request naming both a unit and a shared asset (or neither) is refused with `422 domain_rule_violation`.

## 6. New database models and migrations

- Migration: `packages/db/prisma/migrations/20261220183232_phase6_estate_operations/` (**22 migrations total**; applied — the seed run against the managed database succeeded, which requires these tables to exist).
- New enums: `EstateAssetCategory` (8 values), `EstateAssetStatus` (`PLANNED`, `ACTIVE`, `MAINTENANCE`, `RETIRED`), `ServiceRequestCategory` (7), `ServiceRequestPriority` (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), `ServiceRequestStatus` (`SUBMITTED`, `ACKNOWLEDGED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED`), `EstateAnnouncementCategory` (7), `EstateAnnouncementStatus` (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `ServiceChargeStatus` (`DRAFT`, `ISSUED`, `PAID`, `VOID`), `ManagementTransferType` (5), `ManagementTransferStatus` (`DRAFT`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`), `ManagementTransferItemStatus` (`PENDING`, `IN_PROGRESS`, `COMPLETE`, `NOT_APPLICABLE`).
- New tables: `estate_assets`, `service_requests`, `estate_announcements`, `service_charge_statements`, `management_transfers`, `management_transfer_items` — every table carries soft-delete `deletedAt`, actor columns `onDelete: SetNull`, and indexes on `projectId+deletedAt` (plus targeted indexes such as `estateAssetId` on a service request and `stakeholderId+status` on a statement).
- Additive only: no existing table, column, or constraint changed destructively. Historical rows without a value are tolerated because every new column is nullable or defaulted.
- Repositories added: `estate-assets`, `service-requests`, `estate-announcements`, `service-charges`, `management-transfers`. Each exposes staff variants (`listXsForProject`, `findOwnedX`, `createX`, `updateX`, `softDeleteX`) scoped through `project: { organisationId, deletedAt: null }`, and portal variants (`listXsForPortal`, `findPortalX`) filtering `deletedAt: null` and the caller's own `stakeholderId`.

## 7. Permission changes

- **Two additive internal permissions:** `estate:read` and `estate:manage`, added to the catalogue and granted to `OWNER`, `ADMIN`, and `MANAGER`. Estate reads use `estate:read`; estate writes use `estate:manage`.
- **`CLIENT` remains exactly `["portal:read"]`** — the portal estate endpoints are gated by `portal:read` only, so no internal register is exposed to a client. `MEMBER`, `VIEWER`, and `CONTRACTOR` were not granted estate permissions. No existing role was weakened.

## 8. Audit-event changes

`packages/domain/src/audit.ts` extended so every Phase-6 client and staff action is recorded on the append-only audit trail (actor resolved):

- asset: `estate_asset.created`, `estate_asset.updated`, `estate_asset.deleted`;
- request: `service_request.created`, `service_request.updated`, `service_request.assigned`, `service_request.acknowledged`, `service_request.resolved`, `service_request.closed`, `service_request.cancelled`, `service_request.deleted`;
- announcement: `estate_announcement.created`, `estate_announcement.updated`, `estate_announcement.published`, `estate_announcement.archived`, `estate_announcement.deleted`;
- charge: `service_charge.created`, `service_charge.updated`, `service_charge.issued`, `service_charge.paid`, `service_charge.voided`, `service_charge.deleted`;
- transfer: `management_transfer.created`, `management_transfer.updated`, `management_transfer.item_updated`, `management_transfer.completed`, `management_transfer.cancelled`, `management_transfer.deleted`.

Entity types added: `estate_asset`, `service_request`, `estate_announcement`, `service_charge`, `management_transfer`. The web label maps (`AUDIT_ACTION_LABELS`, `AUDIT_ENTITY_TYPE_LABELS`) cover every new key.

## 9. Storage changes

**None.** Phase 6 introduces no new S3 objects, buckets, or signed-URL behaviour. Private storage remains unchanged.

## 10. Demo / presentation changes

- `packages/db/prisma/seed.ts` extended so the fictional dataset exercises the new foundation: the Marine Drive estate now seeds **5 estate assets** (an inner road, a security gatehouse, a communal borehole in maintenance, a standby generator, and one **private** asset that carries unit A-01 so the shared-versus-private distinction is visible), **4 service requests** (an `IN_PROGRESS` shared-asset request, a client-raised `SUBMITTED` unit request, a `CLOSED` generator request, and a `CANCELLED` request), **4 announcements** (two `PUBLISHED`, one `DRAFT`, one `ARCHIVED`), **3 service-charge statements** (`ISSUED`, `PAID`, `DRAFT`), and **2 management transfers** (one `IN_PROGRESS` with a four-step checklist, one `COMPLETED` with two steps, retained so the responsibility history is preserved). Re-seeding remains idempotent (delete-and-recreate order preserved) and the seed output now reports the estate-operations counts: *"Estate operations: 5 estate assets, 4 service requests, 4 announcements, 3 service charges, and 2 management transfers."*
- Presentation mode (`NEXT_PUBLIC_APP_MODE`) is **not yet** extended with the §15 12-step fictional client journey — that is Phase-7 work (see item 13).

## 11. Tests added

- **Domain (Vitest):** five new files — `estate-asset.test.ts` (5 tests), `service-request.test.ts` (15), `estate-announcement.test.ts` (7), `service-charge.test.ts` (10), and `management-transfer.test.ts` (12) — **49 tests** covering the vocabularies, transition graphs and guards, the shared-versus-private rule (`isSharedEstateAsset`), the single-target rule (`assertServiceRequestTarget`), the announcement publish/archive guards, the charge outstanding rule, the transfer completability rule, and the summary roll-ups. Full domain suite: **41 files / 447 tests, all passing.**
- **API (Vitest integration):** new `apps/api/test/phase6-estate-operations.test.ts` (**60 tests**) across seven suites — shared estate assets (6), service requests (16), client service requests (6), estate announcements (5), service charges (12), management transfers (9), and permissions and audit (6). Notable cases: *"shows the client only the shared assets through the portal"* (asserts the private asset is absent), *"refuses a request that targets both a unit and a shared asset"* (`422 domain_rule_violation`), *"completes the transfer and retains the responsibility history"*, and *"denies a role without estate:read"* (`403 permission_denied`), plus cross-tenant **404** and cross-client (list-exclusion and 404-on-cancel) cases throughout and **audit** assertions that the estate asset, service request, announcement, and transfer lifecycles are recorded. API test files: **23 total.**
- **Web tests:** **none added** — the §17 web-test list and E2E client-journey tests remain outstanding.

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm format` / `pnpm format:check` | ✅ "All matched files use Prettier code style!" |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm typecheck` | ✅ pass — 7 packages (incl. `@ems/db` seed and `@ems/web`) |
| `pnpm test` | ✅ pass — domain **41 files / 447 tests**, API **23 files** incl. the Phase-6 suite **60/60** |
| `pnpm build` | ✅ `@ems/api` tsup success (1.79 MB); `@ems/web` `next build` success (28 routes incl. `/projects/[projectId]/estate-operations`) |
| `pnpm db:seed` | ✅ ran against the managed database and printed the Phase-6 counts |
| `pnpm verify` (full gate) | ✅ **exit 0** (lint → format:check → typecheck → test → build) |

**Note on the full `pnpm test` API run.** The managed Neon database is latency-bound and the complete API integration suite (23 files) runs for a long time (tens of minutes), with transient `P1001` "Can't reach database server" lines during setup that the client's retry extension absorbs. This session the full `pnpm verify` chain (including that run) was executed end-to-end and completed **exit 0**.

## 13. Known limitations

- **Phase 7 is not implemented.** Missing: the §15 presentation completion (the 12-step fictional journey and the labelled demo views), the release verification suite run as a distinct release gate, the security review, and the mobile/desktop visual review, plus the project-status documentation update.
- No web/UI or end-to-end tests yet (§17 web-test list unimplemented).
- Service-charge statements are a **read model only** — no charge computation, interest, or payment reconciliation (deliberate, per the foundation-only scope).
- No external notification delivery (records only). No email/SMS.
- Presentation mode does not yet show the 12-step fictional client journey.

## 14. Production-readiness items still outside this scope

- Provisioning private S3 and wiring real storage credentials.
- Vercel (web) + Render/other (API) deployment, environment/secret management, `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, cold-start handling beyond the existing retry extension.
- Email/SMS/notification delivery channel.
- The full §17 E2E client-journey suite and the §15 presentation journey.
- Phase-7 presentation completion and release verification.

## 15. Deployment notes

- Routes are **unversioned** root-level paths (matching the existing style).
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply the migration with `pnpm db:deploy` in non-interactive environments; the new schema is additive.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.

## 16. Commit hashes and branch status

- `main` is at **`8281907`** (*style: split long lines to improve code readability*), whose tree includes the Phase-6 seed, the estate-operations page and forms, the portal estate section, the API route files, and the Phase-6 test suite. `main` tracks `origin/main`.
- The working tree is **clean**. Per the standing instruction, the developer commits and pushes; the agent did **not** commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.
- Stale branches remain: `chore/phase-0-foundation`, `feature/presentation-experience`.

---

### Phase status

| Phase | Status |
| --- | --- |
| 0 — reconnaissance | ✅ done (report delivered, approved) |
| 1 — client lifecycle, actions, communication | ✅ **complete** (`docs/phase-1-client-interaction-report.md`) |
| 2 — enquiry, site visit, reservation, allocation | ✅ **complete** (`docs/phase-2-client-interaction-report.md`) |
| 3 — transaction workspace and client decisions | ✅ **complete** (`docs/phase-3-client-interaction-report.md`) |
| 4 — construction participation, inspections, handover | ✅ **complete** (`docs/phase-4-client-interaction-report.md`) |
| 5 — defects and after-sales | ✅ **complete** (`docs/phase-5-client-interaction-report.md`) |
| 6 — estate operations foundation | ✅ **complete** (this report) |
| 7 — presentation completion and release verification | ⛔ **not started** |
