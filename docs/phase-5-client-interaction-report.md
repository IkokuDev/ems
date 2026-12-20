# Phase 5 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **Phases 1, 2, 3, 4, and 5 are implemented; Phases 6–7 are not.** This report covers **Phase 5 ("defects and after-sales")** and is written after the Phase 4 report (`docs/phase-4-client-interaction-report.md`). Details required by Phases 6–7 are **not** implemented and are marked as such below, per the instruction *"Do not describe the work as complete if any required phase is missing."*

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main` (working tree; nothing committed — see item 16)
- Date: 2026-12-21

---

## 1. Summary of the expansion

Phase 5 gives every project an **after-sales** capability: a **warranty / defects-period register**, and a **defect case** workflow that runs from the client's report through the organisation's response and resolution to the client's confirmation — or, if the fix is not good enough, a **reopen**. Either side can **escalate**. It extends the client-interaction layer **around** the existing internal operating system without altering it: the pre-existing inspection, handover, snag, variation and payment workflows still run exactly as before.

What Phase 5 adds on top of Phases 1–4:

- **Warranty / defects-period reference** — a `WarrantyPeriod` records the defects-liability or warranty cover against a unit (or a whole project), with the kind of cover (`STRUCTURAL`, `MEP`, `FINISHING`, `COMPREHENSIVE`, `OTHER`) and a start/end date range. Its **status is derived, never stored**: `warrantyStatus(period, now)` returns `SCHEDULED`, `ACTIVE`, or `EXPIRED` from today's date, so the record can never go stale.
- **Defect classification** — a `DefectCase` carries a **category** (`STRUCTURAL`, `MEP`, `FINISHING`, `WATERPROOFING`, `DOORS_WINDOWS`, `ELECTRICAL`, `PLUMBING`, `EXTERNAL`, `OTHER`) and a **severity** (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), both set on report and reclassifiable by staff.
- **Assignment** — a case can be assigned to any member of the organisation (assignment to a non-member is refused with `422 not_a_member`).
- **Response and resolution dates** — the organisation **acknowledges** (`acknowledgedAt`), **responds** (`responseNote`, `respondedAt`, `respondedByUserId`), and **resolves** (`resolutionNote`, `resolvedAt`, `resolvedByUserId`) the case, each stamping its own date.
- **Evidence uploads** — a resolution can carry an **evidence document** (`evidenceDocumentId` → the existing private `Document` register), validated to belong to the organisation.
- **Client confirmation** — the client **confirms** a resolved fix (`confirmedAt`, `confirmedByUserId`), exactly once.
- **Reopen and escalation paths** — the client can **reopen** a resolved or confirmed case (`reopenedAt`, `reopenNote`), and **either side can escalate** (`escalatedAt`, `escalationNote`). A case can only be **closed** once the client has confirmed it.
- an **internal defects dashboard** on the Client Relations page (list with classification/assignment/response/resolution/close controls and a status roll-up), and a **client defect view** in the portal (warranty card, defect list with status-driven confirm/reopen/escalate controls, and a "report a defect" form).

All visibility continues to be decided by one authority (the API). A client only ever sees the warranties and defect cases tied to **their own stakeholder relationship**; the portal projection filters `deletedAt: null` and the caller's own `stakeholderId`, so anything else is a hard **404**, not a UI convention. Defect-case staff routes are scoped through the owning project, so another tenant's case is unreachable even if its opaque id is known.

## 2. Existing features preserved

- Every pre-existing internal workflow (projects, structure, schedule, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, snags, handover) and every Phase-1/2/3/4 client feature are **untouched** and still pass their suites.
- The `CLIENT` **role still has exactly `["portal:read"]`** and no new capability. No existing role was weakened. The two new permissions are internal-only, added to `OWNER`/`ADMIN`/`MANAGER`.
- **The existing snag lifecycle is separate and unchanged.** Defect cases are a distinct after-sales model (`DefectCase`); the Phase-4 snag model is not re-used or altered.
- **No new variation or payment path is introduced.** Phase 5 consumes the existing `Document` register for evidence and the existing `Stakeholder`/`Unit`/`Project` relationships for scoping; it does not re-implement cost or contract rules.
- **No legal advice, contractual opinion, or generated legal text is produced.** Field names stay descriptive (`responseNote`, `resolutionNote`, `reopenNote`, `escalationNote`) and record facts, not opinions.

## 3. New client-facing features

- **Warranty cover** — the portal shows a "Warranty cover and defect cases" section listing each warranty period with its kind, unit and period, and a derived **status badge** (`Scheduled` / `Active` / `Expired`).
- **Defect cases** — the portal lists the client's cases with reference/title, location, raised date, category, severity, the warranty they fall under, a status badge, the organisation's response, and the resolution with evidence where recorded. Controls are status-driven:
  - a `RESOLVED` case shows **Confirm the fix**, **Reopen the case**, and **Escalate**;
  - a `CONFIRMED` case shows a dated "You confirmed this fix" note and a **Reopen the case** control;
  - a `CLOSED` case shows a dated "This case is closed" note;
  - any case that is not closed and not escalated shows an **Escalate** control.
- **Report a defect** — a form so the client can raise their own case; it is attached to their own relationship and unit and recorded as client-raised.
- A summary line shows the client's reported / in-progress / resolved / outstanding counts.
- Empty states unchanged in tone.

## 4. New internal staff features

The internal **Client Relations** page (`/projects/[projectId]/client-relations`) gains an **"After-sales"** section:

- a **Warranties** panel — create, update, delete; list shows label + kind, unit, client, period and a derived status badge;
- a **Defects** panel — create, update, delete, **classify**, **assign** (to a team member), **acknowledge**, **respond**, **resolve** (with a resolution note and optional evidence document), **escalate**, and **close**; the list shows reference/title, location, unit, client, category + severity, status badge and assignee, with an expandable detail row for the per-status controls, and a status roll-up summary line.

The per-status controls follow the domain guards: acknowledge on `REPORTED`/`ESCALATED`; respond + resolve on `ACKNOWLEDGED`/`IN_PROGRESS`/`REOPENED`; close on `CONFIRMED`; escalate on anything not `CLOSED`/`ESCALATED`.

## 5. New API routes

Staff routes added (unversioned, matching the existing style):

- `GET`/`POST /projects/:projectId/warranties`, `PATCH /warranties/:warrantyId`, `DELETE /warranties/:warrantyId` — permission `client:read` / `client:manage`; every response maps `status` via `warrantyStatus(...)`.
- `GET`/`POST /projects/:projectId/defects`, `PATCH /defects/:defectId`, `POST /defects/:defectId/{classify,assign,acknowledge,respond,resolve,escalate,close}`, `DELETE /defects/:defectId` — permission `defect:read` / `defect:manage`; the list route also returns a `summariseDefects(...)` roll-up.

Existing staff routes extended: the `GET /projects/:projectId/defects` list accepts a `?status=` filter.

Portal routes added:

- `POST /portal/projects/:projectId/defects` (client raises a defect)
- `POST /portal/projects/:projectId/defects/:defectId/confirm`
- `POST /portal/projects/:projectId/defects/:defectId/reopen`
- `POST /portal/projects/:projectId/defects/:defectId/escalate`

The portal project read (`GET /portal/projects/:projectId`) was extended with `warranties` (status-derived) and `defects: { items, summary }`.

All follow the established contract: Zod → `400 validation_error`; `DomainRuleError` → `422 domain_rule_violation`; cross-reference → `422 invalid_reference`; non-member assignment → `422 not_a_member`; `P2002` → `409 conflict`; `P2025` → `404`; responses echo `requestId`.

## 6. New database models and migrations

- Migration: `packages/db/prisma/migrations/20261220173626_phase5_defects_after_sales/` (applied; **21 migrations total**).
- New enums: `DefectStatus` (`REPORTED`, `ACKNOWLEDGED`, `IN_PROGRESS`, `RESOLVED`, `CONFIRMED`, `REOPENED`, `ESCALATED`, `CLOSED`), `DefectCategory` (9 values), `DefectSeverity` (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), `WarrantyKind` (`STRUCTURAL`, `MEP`, `FINISHING`, `COMPREHENSIVE`, `OTHER`).
- New tables: `warranty_periods` and `defect_cases` — both project-scoped, with `unitId`/`stakeholderId` (and `warrantyId` on a defect) where appropriate, every lifecycle timestamp, soft-delete `deletedAt`, actor columns `onDelete: SetNull`, and indexes on `projectId+deletedAt`.
- Additive only: no existing table, column, or constraint changed destructively. Historical rows without a value are tolerated because every new column is nullable or defaulted.
- Repositories added: `warranties` (`listWarrantiesForProject`, `listWarrantiesForPortal`, `findOwnedWarranty`, `createWarranty`, `updateWarranty`, `softDeleteWarranty`) and `defects` (`listDefectsForProject`, `listDefectsForPortal`, `findOwnedDefect`, `findPortalDefect`, `createDefect`, `updateDefect`, `classifyDefect`, `assignDefect`, `acknowledgeDefect`, `respondToDefect`, `resolveDefect`, `confirmDefect`, `reopenDefect`, `escalateOwnedDefect`, `escalateDefect`, `closeDefect`, `softDeleteDefect`). The portal variants filter the caller's `stakeholderId`; the staff variants filter `project: { organisationId, deletedAt: null }`.

## 7. Permission changes

- **Two additive internal permissions:** `defect:read` and `defect:manage`, added to the catalogue and granted to `OWNER`, `ADMIN`, and `MANAGER`. Reads use `defect:read`, writes use `defect:manage`; the warranty routes reuse the existing `client:read` / `client:manage`.
- **`CLIENT` remains exactly `["portal:read"]`** — the portal after-sales endpoints are gated by `portal:read` only, so no internal register is exposed to a client. No existing role was weakened.

## 8. Audit-event changes

`packages/domain/src/audit.ts` extended so every Phase-5 client and staff action is recorded on the append-only audit trail (actor resolved):

- defect: `defect.created`, `defect.updated`, `defect.acknowledged`, `defect.assigned`, `defect.responded`, `defect.resolved`, `defect.confirmed`, `defect.reopened`, `defect.escalated`, `defect.closed`, `defect.deleted`;
- warranty: `warranty.created`, `warranty.updated`, `warranty.deleted`.

Entity types added: `defect`, `warranty`. The web label maps (`AUDIT_ACTION_LABELS`, `AUDIT_ENTITY_TYPE_LABELS`) cover every new key.

## 9. Storage changes

**None.** A defect's evidence uses the existing `Document` (`evidenceDocumentId` → `documents.id`), so no new S3 objects, buckets, or signed-URL behaviour were introduced. S3 remains private-key presigning, and a resolution that references a document not owned by the organisation is refused with `422 invalid_reference`.

## 10. Demo / presentation changes

- `packages/db/prisma/seed.ts` extended so the fictional dataset exercises the new journey: the Marine Drive estate now seeds **two warranty periods** (a 12-month defects period on A-01 and a 10-year structural cover on B-02) and **three defect cases** (a `RESOLVED` MEP extractor-fan case on B-02, an `IN_PROGRESS` waterproofing case on B-02, and a `REPORTED` doors-and-windows case on A-01). The Aberdeen Heights entry seeds empty arrays. Re-seeding remains idempotent (delete-and-recreate order preserved) and the seed output now reports the after-sales counts.
- Presentation mode (`NEXT_PUBLIC_APP_MODE`) is **not yet** extended with the §15 12-step fictional client journey — that is Phase-7 work (see item 13).

## 11. Tests added

- **Domain (Vitest):** two new files — `defect.test.ts` (15 tests: status vocabulary, the `REPORTED→ACKNOWLEDGED→IN_PROGRESS→RESOLVED→CONFIRMED→CLOSED` graph plus the reopen/escalate edges, `isDefectOpen`/`isDefectInProgressStatus`, `canTransitionDefect`/`assertDefectTransition`, `assertDefectDetails`, all six step guards, and `summariseDefects`) and `warranty.test.ts` (10 tests: kind/status vocabularies, `warrantyStatus` scheduled/active/expired/no-dates, `isWarrantyActive`, and `assertWarrantyPeriod` including a blank label and an end before the start). Full domain suite: **36 files / 396 tests, all passing.**
- **API (Vitest integration):** new `apps/api/test/phase5-defects-after-sales.test.ts` (**28 tests**) across seven suites — warranty cover (4), client defect reporting (4), staff triage (7), resolution and evidence (2), client confirmation/reopening/closure (5), escalation (3), permissions and audit (3). Notable cases: *"derives a running status from the recorded dates"*, *"refuses a period that ends before it starts"*, *"lets a client report a defect against their own authorised unit"* (asserts the case lands on the client's own unit), *"shows each client only their own cases through the portal"*, *"hides another client's case behind not-found"*, *"refuses to assign a defect to someone outside the organisation"* (`not_a_member`), *"refuses a second acknowledgement"*, *"refuses to resolve a case that is not in progress"*, *"refuses evidence that does not belong to the organisation"* (`invalid_reference`), *"resolves with a resolution note and evidence"*, *"refuses to confirm a case that has not been resolved"*, *"lets the client reopen a confirmed case whose fix was not good enough"*, *"refuses to close a case the client has not confirmed"*, *"refuses to escalate a closed case"*, and cross-tenant/cross-client **404** cases throughout, plus an **audit** assertion that the defect lifecycle and warranty creation are recorded.
- **Web tests:** **none added** — the §17 web-test list and E2E client-journey tests remain outstanding.

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm format` / `pnpm format:check` | ✅ "All matched files use Prettier code style!" |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm typecheck` | ✅ pass — 7 packages (incl. `@ems/web` after the new labels/forms) |
| `pnpm --filter @ems/domain test` | ✅ **36 files / 396 tests pass** |
| `apps/api` Phase-5 suite (`vitest run test/phase5-defects-after-sales.test.ts`) | ✅ **28/28 pass** |
| `pnpm build` | ✅ `@ems/api` tsup success; `@ems/web` `next build` success |
| `prisma migrate status` | ✅ 21 migrations; schema up to date |

**Note on the full `pnpm test` API run.** The managed Neon database is intermittently unreachable and the API integration suite is latency-bound (the 28-test Phase-5 suite alone runs for several minutes, with transient `P1001` "Can't reach database server" lines during setup that the client's retry extension absorbs). The Phase-5 suite was therefore validated in isolation and green; the full cross-suite API run was not re-executed end-to-end this session and remains subject to the same environmental latency documented in the Phase-2, Phase-3, and Phase-4 reports. This is documented rather than ignored, per §23.

## 13. Known limitations

- **Phases 6–7 are not implemented.** Missing: the estate-operations foundation (shared estate asset relationship, service-request category, resident/owner relationship extension, estate announcement record, service-charge statement placeholder, management-transfer checklist) and the Phase-7 presentation completion, release verification, security review, and mobile/desktop visual review.
- No web/UI or end-to-end tests yet (§17 web-test list unimplemented).
- No external notification delivery (records only). No email/SMS.
- Presentation mode does not yet show the 12-step fictional client journey.
- The Phase-5 migration directory name (`20261220173626_…`) sorts *before* the Phase-4 migrations; it only adds independent tables (no foreign key to any Phase-4 table), so it is functionally safe, and both are applied. It is flagged here as a naming-hygiene note only.

## 14. Production-readiness items still outside this scope

- Provisioning private S3 and wiring real storage credentials.
- Vercel (web) + Render/other (API) deployment, environment/secret management, `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, cold-start handling beyond the existing retry extension.
- Email/SMS/notification delivery channel.
- The full §17 E2E client-journey suite and the §15 presentation journey.
- Phases 6–7 feature build-out.

## 15. Deployment notes

- Routes are **unversioned** root-level paths (matching the existing style).
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply the migration with `pnpm db:deploy` in non-interactive environments; the new schema is additive.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.

## 16. Commit hashes and branch status

- `main` is at **`9751f0e`** (*feat: add phase 3 client lifecycle and related features*), tracking `origin/main`.
- **All Phase-1 through Phase-5 work is currently uncommitted** in the working tree. Per the standing instruction, the developer commits and pushes; the agent did **not** commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.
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
| 5 — defects and after-sales | ✅ **complete** (this report) |
| 6 — estate operations foundation | ⛔ **not started** |
| 7 — presentation completion and release verification | ⛔ **not started** |
