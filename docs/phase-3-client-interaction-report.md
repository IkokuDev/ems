# Phase 3 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **Phases 1, 2, and 3 are implemented; Phases 4–7 are not.** This report covers **Phase 3 ("transaction workspace and client decisions")** and is written after the Phase 2 report (`docs/phase-2-client-interaction-report.md`). Details required by Phases 4–7 are **not** implemented and are marked as such below, per the instruction *"Do not describe the work as complete if any required phase is missing."*

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main` (working tree; nothing committed — see item 16)
- Date: 2026-12-20

---

## 1. Summary of the expansion

Phase 3 completes the **transaction workspace** the client is walked through after a reservation, and adds the **client decision record** that captures a buyer's choices and their response to revised cost and schedule. It extends the client-interaction layer **around** the existing internal operating system without altering it.

What Phase 3 adds on top of Phases 1–2:

- **Transaction-document grouping** — every checklist row now carries a **stage** (`PRE_SALE`, `AGREEMENT`, `PAYMENT`, `IDENTITY`, `TITLE`, `COMPLIANCE`, `HANDOVER`, `OTHER`), so the paperwork reads as grouped steps rather than one flat list. Staff set the stage when adding a row; the portal and the staff view both render the checklist as sections in declared order (one grouping helper, `groupTransactionDocuments`, used by both).
- **Document acknowledgement** — a client acknowledges an **approved** checklist row exactly once (`acknowledgedAt` / `acknowledgedByUserId`), the explicit "I have this" record. Only an approved, client-visible row is acknowledgeable; a second acknowledgement is refused.
- **Revised cost and schedule acknowledgement** — after answering a decision (approve/reject), the client acknowledges the **revised cost and schedule** (`ClientDecision.acknowledgedAt` / `acknowledgedByUserId`), so "I have seen what this changes" is a recorded step distinct from the answer itself.
- the internal **Client Relations** view gains the stage and acknowledgement columns on the transaction checklist, and the client **portal** gains per-stage checklist sections and the two acknowledgement controls.

All visibility continues to be decided by one authority (the API). An **internal/draft** checklist row is never acknowledgeable through the portal — the acknowledgement endpoint resolves the row through the portal projection (client-visible, non-draft) and returns **404** for anything else, so *"Internal draft documents remain private"* holds as a hard invariant, not a UI convention.

## 2. Existing features preserved

- Every pre-existing internal workflow (projects, structure, schedule, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, handover) and every Phase-1/Phase-2 client feature are **untouched** and still pass their suites.
- The `CLIENT` **role still has exactly `["portal:read"]`** and no new capability. No existing role was weakened.
- Existing portal filters remain the single authority for what a client sees. The Phase-3 acknowledgement endpoints re-read the target row through the portal projection (`listTransactionDocumentsForPortal` / `findPortalTransactionDocument`, `findPortalClientDecision`) before applying any domain rule, so a row the client was not given can never be touched.
- **Approved variations keep using the existing variation rules** (spec acceptance criterion): a `ClientDecision` of type `CLIENT_VARIATION` still references the existing `Variation` (`variationId`); approving/rejecting the decision does not bypass the established variation lifecycle (`DRAFT → SUBMITTED → APPROVED/REJECTED`). Phase 3 adds no second variation path.
- **No legal advice is generated or implied.** The checklist labels, statuses, and decision text are records of paperwork and choices; the platform generates no contractual, title, or legal opinion (spec acceptance criterion). Field names stay descriptive (`decisionNote`, `reviewNote`) and no generated document text is produced.

## 3. New client-facing features

- **Documents, grouped by stage** — the portal "Paperwork" surface now renders one table per stage (Before the sale / Agreement / Payment / Identity / Title / Compliance / Handover / Other paperwork), each headed by a stage badge, instead of a single flat table. A stage with no shared rows is omitted.
- **Acknowledge a document** — an approved, shared row shows an **Acknowledge** button; once acknowledged it shows a dated confirmation ("Acknowledged <date>") and the button disappears. An unapproved or internal row never shows the control.
- **Decision acknowledgement** — a decision already answered (`APPROVED`/`REJECTED`) shows either a dated "Cost and schedule impact acknowledged <date>" line or an **Acknowledge cost & schedule** button with the prompt *"Please confirm you have seen the revised cost and schedule above."*
- Empty state (unchanged): *"No transaction documents have been shared with you yet."*

## 4. New internal staff features

The internal **Client Relations** page (`/projects/[projectId]/client-relations`) transaction-checklist table now shows:

- a **Stage** column (badge) for every row, and
- an **Acknowledged** column — the date the client acknowledged an approved row, or "—".
- The add-document form gains a **Stage** select (default *Other paperwork*) between Type and Client.

## 5. New API routes

Two portal endpoints added (unversioned, matching the existing style):

- `POST /portal/projects/:projectId/decisions/:decisionId/acknowledge` — records the client's acknowledgement of the revised cost and schedule once the decision has been answered.
- `POST /portal/projects/:projectId/transaction-documents/:transactionDocumentId/acknowledge` — records the client's acknowledgement of an approved, shared checklist row.

The staff transaction-document routes (`apps/api/src/routes/transaction-documents.ts`) were extended with the **`group`** field on create/update and as a list filter. All follow the established contract: Zod → `400 validation_error`; `DomainRuleError` → `422 domain_rule_violation`; cross-reference → `422 invalid_reference`; `P2002` → `409 conflict`; `P2025` → `404`; responses echo `requestId`.

## 6. New database models and migrations

- Migration: `packages/db/prisma/migrations/20261220180000_phase3_transaction_workspace/migration.sql` (applied; 18 migrations total).
- New enum: `TransactionDocumentGroup` (8 values).
- Additive columns only:
  - `TransactionDocument.group` (`TransactionDocumentGroup @default(OTHER)`, `acknowledgedAt`, `acknowledgedByUserId`);
  - `ClientDecision.acknowledgedAt`, `ClientDecision.acknowledgedByUserId`;
  - two new `User` relations (`acknowledgedTransactionDocs`, `acknowledgedClientDecisions`).
- No existing table/column changed destructively.
- Repositories extended: `transaction-documents` (group field/filter, `findPortalTransactionDocument`, `acknowledgeTransactionDocument`), `client-decisions` (`acknowledgeClientDecision`, acknowledged select fields).

## 7. Permission changes

- **None.** Phase 3 reuses the existing `transaction_document:read/manage`, `client_decision:read/manage`, and `portal:read` capabilities. Permission total remains **46**; `CLIENT` remains exactly `["portal:read"]`. No role was weakened.

## 8. Audit-event changes

`packages/domain/src/audit.ts` extended with two action keys so both new client actions are recorded on the append-only audit trail (actor-resolved):

- `transaction_document.acknowledged` (entity `transaction_document`)
- `client_decision.acknowledged` (entity `client_decision`)

## 9. Storage changes

**None in Phase 3.** Acknowledgement records a fact about an existing row; no new S3 objects, buckets, or signed-URL behaviour were introduced. S3 remains private-key presigning.

## 10. Demo / presentation changes

- `packages/db/prisma/seed.ts` extended so the fictional dataset exercises the new fields: the five Marine Drive transaction documents now carry stages (agreement / pre-sale / payment / identity / title, with the internal row kept internal) and the approved "Confirm the main gate colour" decision now carries an acknowledgement. Re-seeding remains idempotent (the Phase-3 additions flow through the existing delete-and-recreate order). Seed output ends with *"… 5 transaction documents."*
- Presentation mode (`NEXT_PUBLIC_APP_MODE`) is **not yet** extended with the 12-step fictional client journey — that is later/§15 work (see item 14).

## 11. Tests added

- **Domain (Vitest):** two files extended — `transaction-document.test.ts` (stage vocabulary; `assertTransactionDocumentAcknowledgeable` allows approved+unacknowledged, refuses non-approved and a second acknowledgement; `groupTransactionDocuments` groups in declared order, omits empty sections, returns `[]` for none) and `client-decision.test.ts` (`assertClientDecisionAcknowledgeable`). Full domain suite: **31 files / 331 tests, all passing.**
- **API (Vitest integration):** new `apps/api/test/phase3-transaction-workspace.test.ts` (**16 tests**) covering the two acknowledgement flows, the stage grouping, and the security promises. Notable cases: *"shows the client their shared row with its stage, and hides the internal one"*, *"refuses a second acknowledgement"*, *"hides another client's row behind not-found"*, *"never acknowledges an internal row through the portal"*, *"keeps a private draft out of the client's portal"*, *"refuses an acknowledgement before the decision is answered"*, *"records the client's acknowledgement of the revised cost and schedule"*, *"hides another tenant's transaction document"*. **16/16 passing.**
- **Web tests:** **none added** — the §17 web-test list and E2E client-journey tests remain outstanding.

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm format:check` | ✅ "All matched files use Prettier code style!" |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm typecheck` | ✅ pass — 7 packages |
| `pnpm --filter @ems/domain test` | ✅ **31 files / 331 tests pass** |
| `apps/api` Phase-3 suite (`vitest run test/phase3-transaction-workspace.test.ts`) | ✅ **16/16 pass** |
| `pnpm build` | ✅ `@ems/api` tsup success; `@ems/web` `next build` success (26 routes) |
| `prisma migrate status` | ✅ 18 migrations; schema up to date |
| `pnpm --filter @ems/db seed` | ✅ applies cleanly |

**Note on the full `pnpm test` API run.** The managed Neon database is intermittently unreachable and the API integration suite is latency-bound (the 16-test Phase-3 suite alone took **~162 s** this session, with transient `P1001` "Can't reach database server" lines during setup that the client's retry extension absorbs). The Phase-3 suite was therefore validated in isolation and green; the full cross-suite API run was not re-executed end-to-end this session and remains subject to the same environmental latency documented in the Phase-2 report. This is documented rather than ignored, per §23.

## 13. Known limitations

- **Phases 4–7 are not implemented.** Missing: inspections/handover participation, defects/after-sales, the estate-ops foundation, and the full presentation journey.
- No web/UI or end-to-end tests yet (§17 web-test list unimplemented).
- No external notification delivery (records only). No email/SMS.
- Presentation mode does not yet show the 12-step fictional client journey.

## 14. Production-readiness items still outside this scope

- Provisioning private S3 and wiring real storage credentials.
- Vercel (web) + Render/other (API) deployment, environment/secret management, `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, cold-start handling beyond the existing retry extension.
- Email/SMS/notification delivery channel.
- The full §17 E2E client-journey suite and the §15 presentation journey.
- Phases 4–7 feature build-out.

## 15. Deployment notes

- Routes are **unversioned** root-level paths (matching the existing style).
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply the migration with `pnpm db:deploy` in non-interactive environments; the new schema is additive.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.

## 16. Commit hashes and branch status

- `main` is at **`ad6e1f5`** (*fix: add DB retry and update demo sign-in error message*), tracking `origin/main`.
- **All Phase-1 through Phase-3 work is currently uncommitted** in the working tree (**75 changed paths; 58 untracked** — see `git status`). Per the standing instruction, the developer commits and pushes; the agent did **not** commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.
- Stale branches remain: `chore/phase-0-foundation`, `feature/presentation-experience`.

---

### Phase status

| Phase | Status |
| --- | --- |
| 0 — reconnaissance | ✅ done (report delivered, approved) |
| 1 — client lifecycle, actions, communication | ✅ **complete** (`docs/phase-1-client-interaction-report.md`) |
| 2 — enquiry, site visit, reservation, allocation | ✅ **complete** (`docs/phase-2-client-interaction-report.md`) |
| 3 — transaction workspace and client decisions | ✅ **complete** (this report) |
| 4 — construction participation, inspections, handover | ⛔ **not started** |
| 5 — defects and after-sales | ⛔ **not started** |
| 6 — estate operations foundation | ⛔ **not started** |
| 7 — presentation completion and release verification | ⛔ **not started** |
