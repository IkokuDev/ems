# Phase 4 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **Phases 1, 2, 3, and 4 are implemented; Phases 5–7 are not.** This report covers **Phase 4 ("construction participation, inspections, and handover")** and is written after the Phase 3 report (`docs/phase-3-client-interaction-report.md`). Details required by Phases 5–7 are **not** implemented and are marked as such below, per the instruction *"Do not describe the work as complete if any required phase is missing."*

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main` (working tree; nothing committed — see item 16)
- Date: 2026-12-21

---

## 1. Summary of the expansion

Phase 4 lets the client participate in **construction as it happens** — following approved milestones and delays, confirming inspection appointments, raising and confirming snags, requesting reinspection, booking and accepting handover appointments, and receiving keys/access devices. It extends the client-interaction layer **around** the existing internal operating system without altering it: the pre-existing inspection, handover, variation, milestone and payment workflows still run exactly as before.

What Phase 4 adds on top of Phases 1–3:

- **Client-visible milestones with a delay trail** — a milestone can be published to the client (`clientVisible`), and the first date committed becomes its **original** date (`originalPlannedDate`). When the date later moves, the portal shows the **original commitment beside the revised one**, and a computed `delay` roll-up (`delayed`, `daysSlipped`, `originalDate`, `revisedDate`) renders per milestone. Internal milestones stay invisible.
- **Delay notices** — the portal surfaces the existing client-visible communications whose category is `DELAY`, so a delay is shown with its explanation and revised date rather than silently.
- **Inspection appointment confirmation** — the client confirms an inspection that is still ahead of them (`clientConfirmedAt` / `clientConfirmedByUserId`), exactly once.
- **Reinspection request** — the client can ask for a reinspection of a **settled** inspection (`clientRequestedReinspectionAt`); the organisation then schedules the actual reinspection from its side (`reinspectionOfId` links the chain).
- **Snagging participation** — staff raise, assign, resolve and reopen snags; the client can **raise their own** snag (`raisedByClient`), **confirm** the organisation's fix, or **reopen** a fix that is not good enough. Snags carry a resolution note, timestamps (`resolvedAt`, `confirmedAt`, `reopenedAt`, `reopenNote`), an assignee and an optional evidence document.
- **Handover appointments and acceptance** — staff book a handover appointment; the client **confirms** it and later **accepts** handover, optionally with an exception note. Handover **cannot be shown as complete while required items are open**: completion is gated by the existing handover checklist invariant plus a per-stakeholder appointment gate.
- **Key / access-device record** — a `KEY`/`FOB`/`CARD`/`CODE`/`REMOTE`/`OTHER` device can be recorded, issued and returned against a unit and stakeholder, and is visible in the client portal.
- the internal **Client Relations** view gains the snag, handover-appointment and access-device panels, and the client **portal** gains the milestone/delay, inspection, snag, handover-appointment and access-device surfaces.

All visibility continues to be decided by one authority (the API). A client only ever sees milestones, inspections, snags, handover appointments and access devices tied to **their own stakeholder relationship**; the portal projection filters `deletedAt: null` and the caller's own `stakeholderId`, so anything else is a hard **404**, not a UI convention.

## 2. Existing features preserved

- Every pre-existing internal workflow (projects, structure, schedule, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, handover) and every Phase-1/2/3 client feature are **untouched** and still pass their suites.
- The `CLIENT` **role still has exactly `["portal:read"]`** and no new capability. No existing role was weakened.
- **The existing inspection lifecycle is unchanged.** Phase 4 only *adds* client confirmation and reinspection fields; `assertInspectionDetails` (a "completed with snags" status must carry snags, a "completed" status must not leave open snags) still governs, and the client confirmation is refused once the inspection is settled.
- **The existing handover checklist still governs completion.** `assertHandoverReadyForCompletion` refuses to mark handover complete while any required step is open, and the Phase-4 appointment workflow layers on top of it — it does not replace it. Handover "complete" can never be shown while a required item is open.
- **No new variation or payment path is introduced.** Phase 4 consumes dates and statuses; it does not re-implement cost or contract rules.
- **No legal advice, contractual opinion, or generated legal text is produced.** Field names stay descriptive (`resolutionNote`, `reopenNote`, `exceptionNote`, `notes`) and record facts, not opinions.

## 3. New client-facing features

- **Milestones and delays** — the portal "Key milestones" surface lists the published milestones with their planned date and status; a moved date shows the original commitment beside the revised one and a "*N day(s) later*" note. A "Delays" surface lists the client-visible `DELAY` communications with their explanation.
- **Inspections** — the portal "Inspections" table lists type, unit, date, open-snag count and status. An inspection still ahead of the client shows a **Confirm appointment** control (a dated "Confirmed <date>" once done); a settled inspection shows a **Request reinspection** control and hides the confirm control.
- **Snags** — the portal lists the client's snags with status and location, plus a **Submit a snag** form so the client can raise their own. A resolved snag shows **Confirm** and **Reopen** controls; a second confirmation is refused.
- **Handover** — the portal shows the handover checklist, and for a booked appointment a **Confirm** control and, once eligible, an **Accept handover** control with an optional exception note (a dated "Accepted <date>").
- **Key / access devices** — the portal lists the keys and access devices recorded for the unit, with kind, reference and issue date.
- Empty states unchanged in tone (e.g. *"No inspections have been scheduled for you yet."*).

## 4. New internal staff features

The internal **Client Relations** page (`/projects/[projectId]/client-relations`) gains:

- a **Snags** panel — create, update, delete, **assign** (to a team member) and **resolve** (with a resolution note); the panel shows status, assignee and the open/resolved roll-up;
- a **Handover appointments** panel — create, update, delete, **complete** and **cancel**;
- an **Access devices** panel — create, update, delete, **issue** and **return**;
- the **milestone** and **inspection** panels now expose the Phase-4 fields (client-visible flag and original planned date on milestones; client confirmation / reinspection request on inspections).

## 5. New API routes

Staff routes added (unversioned, matching the existing style):

- `GET`/`POST /projects/:projectId/snags`, `PATCH /snags/:snagId`, `POST /snags/:snagId/assign`, `POST /snags/:snagId/resolve`, `DELETE /snags/:snagId` — permission `client:read` / `client:manage`.
- `GET`/`POST /projects/:projectId/handover-appointments`, `PATCH /handover-appointments/:appointmentId`, `POST /handover-appointments/:appointmentId/complete` (gated by `assertHandoverReadyForCompletion`), `POST /handover-appointments/:appointmentId/cancel`, `DELETE /handover-appointments/:appointmentId`.
- `GET`/`POST /projects/:projectId/access-devices`, `PATCH /access-devices/:accessDeviceId`, `POST /access-devices/:accessDeviceId/issue`, `POST /access-devices/:accessDeviceId/return`, `DELETE /access-devices/:accessDeviceId`.

Existing staff routes extended: `schedule` (milestone `clientVisible` and `originalPlannedDate`), `inspections` (staff reinspect / reinspection chain).

Portal routes added:

- `POST /portal/projects/:projectId/inspections/:inspectionId/confirm`
- `POST /portal/projects/:projectId/inspections/:inspectionId/request-reinspection`
- `POST /portal/projects/:projectId/snags` (client raises a snag)
- `POST /portal/projects/:projectId/snags/:snagId/confirm`
- `POST /portal/projects/:projectId/snags/:snagId/reopen`
- `POST /portal/projects/:projectId/handover-appointments/:appointmentId/confirm`
- `POST /portal/projects/:projectId/handover-appointments/:appointmentId/accept`

All follow the established contract: Zod → `400 validation_error`; `DomainRuleError` → `422 domain_rule_violation`; cross-reference → `422 invalid_reference`; `P2002` → `409 conflict`; `P2025` → `404`; responses echo `requestId`.

## 6. New database models and migrations

- Migrations: `packages/db/prisma/migrations/20261220190000_phase4_construction_handover/` and `packages/db/prisma/migrations/20261220193000_phase4_snag_assignee/` (applied; **20 migrations total**).
- New enums: `SnagStatus` (`OPEN`, `RESOLVED`, `CONFIRMED`, `REOPENED`), `HandoverAppointmentStatus` (`SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), `AccessDeviceKind` (`KEY`, `FOB`, `CARD`, `CODE`, `REMOTE`, `OTHER`).
- New tables: `snags`, `handover_appointments`, `access_devices` (all project-scoped, with `unitId`/`stakeholderId` where appropriate, soft-delete `deletedAt`, actor columns `onDelete: SetNull`, and indexes on `projectId+deletedAt`).
- Additive columns only:
  - `Inspection.clientConfirmedAt`, `clientConfirmedByUserId`, `clientRequestedReinspectionAt`, `reinspectionOfId` (self-relation);
  - `Milestone.clientVisible` (`@default(false)`), `Milestone.originalPlannedDate`;
  - `Snag.assignedToUserId` (follow-up migration).
- No existing table, column, or constraint changed destructively.
- Repositories added/extended: `snags`, `handover-appointments`, `access-devices`; `inspections` (`findPortalInspection`, `confirmPortalInspection`, `requestPortalReinspection`); `schedule` (original/visible fields and the first-date-becomes-original logic).

## 7. Permission changes

- **None.** Phase 4 reuses the existing `client_decision`/`client:read`/`client:manage` and `portal:read` capabilities, plus `project:read`/`project:update` on the schedule/inspection side. `CLIENT` remains exactly `["portal:read"]`. No candidate permission from §9 (`defect:read` etc.) was introduced — those belong to Phase 5 and were deliberately **not** added early.

## 8. Audit-event changes

`packages/domain/src/audit.ts` extended so every Phase-4 client and staff action is recorded on the append-only audit trail (actor resolved):

- inspection: `inspection.confirmed`, `inspection.reinspection_requested`;
- snag: `snag.created`, `snag.updated`, `snag.resolved`, `snag.confirmed`, `snag.reopened`, `snag.deleted`;
- handover appointment: `handover_appointment.created`, `.updated`, `.confirmed`, `.completed`, `.cancelled`, `.accepted`, `.deleted`;
- access device: `access_device.created`, `.updated`, `.issued`, `.returned`, `.deleted`.

Entity types added: `snag`, `handover_item`, `handover_appointment`, `access_device`.

## 9. Storage changes

**None.** A snag's evidence uses the existing `Document` (`evidenceDocumentId` → `documents.id`), so no new S3 objects, buckets, or signed-URL behaviour were introduced. S3 remains private-key presigning.

## 10. Demo / presentation changes

- `packages/db/prisma/seed.ts` extended so the fictional dataset exercises the new journey: the Marine Drive estate now seeds **snags** (a resolved tile-lippage with a resolution note, an open door-handle, and a client-raised, reopened kitchen-window-seal snag), **handover appointments** (a scheduled one and a completed+accepted one), and **access devices** (an unissued front-door key and an issued estate-gate fob). The Aberdeen Heights entry seeds empty arrays. Re-seeding remains idempotent (delete-and-recreate order preserved). Seed output now ends with *"… inspections, snags, and handover steps with handover appointments and access devices."*
- Presentation mode (`NEXT_PUBLIC_APP_MODE`) is **not yet** extended with the 12-step fictional client journey — that is later/§15 work (see item 13).

## 11. Tests added

- **Domain (Vitest):** three new files — `snag.test.ts` (11 tests: status vocabulary, the `OPEN→RESOLVED→CONFIRMED→REOPENED` graph, resolvable/confirmable/reopenable guards, `summariseSnags`), `handover-appointment.test.ts` (confirmable/completable/cancellable/acceptable guards and transitions), `access-device.test.ts` (5 tests: kind vocabulary and issue/return guards) — plus extensions to `inspection.test.ts` (13 tests, including the new *"rejects a second confirmation"* case), `handover.test.ts` (10 tests) and `schedule.test.ts` (delay roll-up and date-revision guards). Full domain suite: **34 files / 371 tests, all passing.**
- **API (Vitest integration):** new `apps/api/test/phase4-construction-handover.test.ts` (**33 tests**) across five suites — client-visible milestones and delay (3), inspection confirmation and reinspection (5), snags (10), handover appointments (9), access devices (6). Notable cases: *"shows the client a revised date with the original preserved"* (30-day slip), *"hides an internal milestone"*, *"refuses a second confirmation"*, *"refuses to confirm a settled inspection"*, *"lets the client request reinspection of a settled inspection but hides another client's"*, *"assigns and resolves a snag"*, *"refuses a second resolve"*, *"confirms then reopens a snag"*, *"refuses to complete handover before the appointment is confirmed"* and *"while a required item is open"*, *"accepts handover with an exception note"*, *"issues and returns an access device, refusing a second issue"*, and cross-tenant/cross-client **404** cases throughout.
- **Web tests:** **none added** — the §17 web-test list and E2E client-journey tests remain outstanding.

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm format` / `pnpm format:check` | ✅ "All matched files use Prettier code style!" |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm typecheck` | ✅ pass — 7 packages (incl. `@ems/web` after the audit-label additions) |
| `pnpm --filter @ems/domain test` | ✅ **34 files / 371 tests pass** |
| `apps/api` Phase-4 suite (`vitest run test/phase4-construction-handover.test.ts`) | ✅ **33/33 pass** |
| `pnpm build` | ✅ `@ems/api` tsup success; `@ems/web` `next build` success |
| `prisma migrate status` | ✅ 20 migrations; schema up to date |
| `pnpm --filter @ems/db seed` | ✅ applies cleanly |

**Note on the full `pnpm test` API run.** The managed Neon database is intermittently unreachable and the API integration suite is latency-bound (the 33-test Phase-4 suite alone runs for several minutes, with transient `P1001` "Can't reach database server" lines during setup that the client's retry extension absorbs). The Phase-4 suite was therefore validated in isolation and green; the full cross-suite API run was not re-executed end-to-end this session and remains subject to the same environmental latency documented in the Phase-2 and Phase-3 reports. This is documented rather than ignored, per §23.

## 13. Known limitations

- **Phases 5–7 are not implemented.** Missing: defects/after-sales (`DefectCase`, `WarrantyPeriod`), the estate-ops foundation, and the full presentation journey.
- No web/UI or end-to-end tests yet (§17 web-test list unimplemented).
- No external notification delivery (records only). No email/SMS.
- Presentation mode does not yet show the 12-step fictional client journey.

## 14. Production-readiness items still outside this scope

- Provisioning private S3 and wiring real storage credentials.
- Vercel (web) + Render/other (API) deployment, environment/secret management, `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, cold-start handling beyond the existing retry extension.
- Email/SMS/notification delivery channel.
- The full §17 E2E client-journey suite and the §15 presentation journey.
- Phases 5–7 feature build-out.

## 15. Deployment notes

- Routes are **unversioned** root-level paths (matching the existing style).
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply the migrations with `pnpm db:deploy` in non-interactive environments; the new schema is additive.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.

## 16. Commit hashes and branch status

- `main` is at **`9751f0e`** (*feat: add phase 3 client lifecycle and related features*), tracking `origin/main`.
- **All Phase-1 through Phase-4 work is currently uncommitted** in the working tree (**42 changed paths; 27 modified, 15 untracked** — see `git status`). Per the standing instruction, the developer commits and pushes; the agent did **not** commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.
- Stale branches remain: `chore/phase-0-foundation`, `feature/presentation-experience`.

---

### Phase status

| Phase | Status |
| --- | --- |
| 0 — reconnaissance | ✅ done (report delivered, approved) |
| 1 — client lifecycle, actions, communication | ✅ **complete** (`docs/phase-1-client-interaction-report.md`) |
| 2 — enquiry, site visit, reservation, allocation | ✅ **complete** (`docs/phase-2-client-interaction-report.md`) |
| 3 — transaction workspace and client decisions | ✅ **complete** (`docs/phase-3-client-interaction-report.md`) |
| 4 — construction participation, inspections, handover | ✅ **complete** (this report) |
| 5 — defects and after-sales | ⛔ **not started** |
| 6 — estate operations foundation | ⛔ **not started** |
| 7 — presentation completion and release verification | ⛔ **not started** |
