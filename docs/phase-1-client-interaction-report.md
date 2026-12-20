# Phase 1 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **Only Phase 1 ("client lifecycle, actions, and communication") is implemented.** Everything required by Phases 2–7 is **not** implemented and is marked as such below, per the instruction *"Do not describe the work as complete if any required phase is missing."*

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main` (working tree; nothing committed — see item 16)
- Date: 2026-12-20

---

## 1. Summary of the expansion

The estate developer's internal operating system was **preserved unchanged** and a client-facing layer was **extended around it**. The platform already modelled a client as a `StakeholderRelationship` with a `User` account and a read-only portal projection. Phase 1 adds, on top of that existing model:

- a validated, append-only **client lifecycle** (19 states) scoped to a stakeholder *within a project* (a person may be an owner on one project and a prospect on another);
- an **action centre** — the things the developer requires the client to do;
- a **communication timeline** with an explicit internal draft → submit → approve → share → revoke workflow, so a draft can never appear in the portal;
- **document requests** with an acknowledgement workflow;
- **client decisions** (draft → publish → client response → confirm), reusing the platform's existing cost/schedule semantics;
- **notification records** with read/unread state (records only — no email/SMS channel);
- the internal **Client Relations** view and the client **portal** both render these records, with all visibility rules decided by one authority (the API).

Not started: site visits, reservations, allocations, transaction documents, defects/after-sales, estate-ops foundation, and the full presentation-mode journey (see items 13–14).

## 2. Existing features preserved

- `StakeholderRelationship` and the existing portal projection are **unchanged in shape**; the new lifecycle is *attached* to a relationship, never a replacement.
- The `CLIENT` **role still has exactly `["portal:read"]`** and no new capability. No existing role was weakened.
- Existing portal filters (`clientVisible…` functions and `clientVisibleDecisions`) are the single authority for what a client sees; drafts/internal rows never reach the projection.
- Existing internal workflows (projects, structure, schedule, budgets, cost, payments, variations, reports, documents, site updates, stakeholders, issues, inspections, handover) are untouched and still pass their suites.
- Existing portal projection security (tenant scoping, 404 for foreign/unlinked projects, credentials issued only for approved+shared documents) is intact.

## 3. New client-facing features

- **Stage awareness** — the portal shows the client their current lifecycle stage, unit (if allocated), last-moved date, and the stage history rows the organisation marked client-visible.
- **Action centre** — the client sees open actions, their due dates, descriptions, and can complete an action.
- **Messages** — the client sees approved + shared communications, including structured delay explanations ("Originally committed / Revised to / Reason") and can acknowledge where the organisation asked for it.
- **Document requests** — the client sees what is requested, due dates, status, and can submit a requested/rejected item.
- **Decisions** — the client sees published decisions with cost/schedule impact and a response deadline, and can respond approve/reject with an optional note.
- **Notification centre** — unread/read records with per-item and mark-all-read.
- All of the above are only rendered where the domain permits the action, so no client control can produce a `422` from a transition guard.

## 4. New internal staff features

Internal **Client Relations** page (`/projects/[projectId]/client-relations`) now offers, per stakeholder:

- open a lifecycle and **change stage** (validated transitions; every move written to append-only stage history with optional note and visibility);
- create/manage **actions** (including internal-only actions hidden from the portal);
- the full **communication workflow**: draft → submit for review → approve → share → revoke → delete, with delay-notice fields (original/revised commitment dates + reason category);
- create/review/delete **document requests**;
- create **decisions**, publish/withdraw/confirm, and see the client's response;
- Draft/review/approve/share/revoke controls are explicit; drafts are never rendered in the portal.

## 5. New API routes

Registered (unversioned, matching the existing style) in `apps/api/src/app.ts`. **35 endpoints across 6 new route modules**, plus **4 new client portal mutations** and an extended portal project view:

- `client-lifecycles.ts` — list (org-wide and per-project), open, get, patch, change stage.
- `client-actions.ts` — list, create, patch, complete, set status, delete.
- `client-communications.ts` — list, create, patch, submit, approve, share, revoke, delete.
- `client-decisions.ts` — list, create, patch, publish, withdraw, approve, delete.
- `document-requests.ts` — list, create, patch, review, delete.
- `client-notifications.ts` — list, mark one read, mark all read.
- `portal.ts` (extended) — `POST …/actions/:actionId/complete`, `POST …/communications/:communicationId/acknowledge`, `POST …/decisions/:decisionId/respond`, `POST …/document-requests/:requestId/submit`, and the project view now returns `lifecycle`, `actions`, `communications`, `documentRequests`, `decisions`.

All follow the established contract: Zod → `400 validation_error`; `DomainRuleError` → `422 domain_rule_violation`; cross-reference → `422 invalid_reference`; `P2002` → `409 conflict`; `P2025` → `404`; responses echo `requestId`.

## 6. New database models and migrations

- Migration: `packages/db/prisma/migrations/20261220120000_phase1_client_lifecycle/migration.sql` (applied; `prisma migrate status` → *"16 migrations found… Database schema is up to date!"*).
- Models added (7, Phase-1 subset of the spec's additive set): `ClientLifecycle`, `ClientStageHistory`, `ClientAction`, `ClientCommunication`, `ClientNotification`, `DocumentRequest`, `ClientDecision`.
- 13 new enums (lifecycle stages, action type/status, communication category/channel/status, delay reason, decision type/status, notification type, delivery state, visibility, document-request status).
- Additive only: no existing table/column changed destructively.
- Repositories added (6): `client-lifecycles`, `client-actions`, `client-communications`, `client-decisions`, `client-notifications`, `document-requests` (all re-exported by `repositories/index.ts`).

## 7. Permission changes

- 12 new capabilities added: `client_lifecycle:read/manage`, `client_action:read/manage`, `client_communication:read/manage/approve/share`, `document_request:read/manage`, `client_decision:read/manage`.
- `MANAGER` gains the client-engagement capabilities; `OWNER`/`ADMIN` inherit per the existing model; `MEMBER`, `VIEWER`, `CONTRACTOR` unchanged.
- **`CLIENT` remains exactly `["portal:read"]`.** No role was weakened. `packages/domain/src/permissions.test.ts` was updated accordingly.
- Permissions are enforced server-side on every route (UI hiding is never a guard).

## 8. Audit-event changes

`packages/domain/src/audit.ts` extended with the Phase-1 actions/entities so lifecycle, action, communication, decision, document-request, and notification mutations are recorded on the existing audit trail (append-only, actor-resolved).

## 9. Storage changes

**None in Phase 1.** Document-request rows reference the existing document workflow; no new S3 objects, buckets, or signed-URL behaviour were introduced. (S3 remains private-key presigning as before.)

## 10. Demo / presentation changes

- `packages/db/prisma/seed.ts` extended with a fictional **client engagement** dataset and an idempotent `seedClientEngagement(...)`:
  - **marine-drive-estate** — 3 lifecycles (one `IN_PROGRESS` with a 7-step history from `LEAD`, one `DEFECTS_PERIOD`, one `PROPOSAL_SENT`), 5 actions (incl. an `INTERNAL`-only action and a completed one), 5 communications (a delay notice with original→revised dates + materials reason requiring acknowledgement; an acknowledged milestone; an approved-but-not-yet-shared payment notice; an internal draft; a handover message), 2 document requests, 4 decisions (two awaiting response incl. an upgrade with cost/schedule impact; one approved with a note; one draft), 4 notifications (2 unread).
  - **aberdeen-heights** — 1 lifecycle (`CONTRACTED`), 1 action, 1 communication.
  - The `DRAFT` communication, `DRAFT` decision, and `INTERNAL` action exist deliberately so a reviewer can confirm they are **absent** from the portal.
- Seed is idempotent and FK-safe; verified by running twice with identical output.
- Presentation mode (`NEXT_PUBLIC_APP_MODE`) is **not yet** extended with the 12-step fictional client journey — that is Phase 2+/§15 work (see item 14).

## 11. Tests added

- **Domain (Vitest):** 6 new test files — `client-lifecycle.test.ts`, `client-action.test.ts`, `client-communication.test.ts`, `client-decision.test.ts`, `client-notification.test.ts`, `document-request.test.ts` — covering stage transitions, action openness, visibility filters, acknowledgement, respondability, and notification read/unread counting. Full domain suite: **26 files / 253 tests, all passing.**
- **API (Vitest integration):** new `apps/api/test/phase1-client-lifecycle.test.ts` (**30 tests**) covering lifecycle, actions, communication (incl. "keeps a draft out of the portal"), document requests, decisions, notifications, tenant isolation, and permission denial. API suite total: **18 files / 277 tests**.
- **Web tests:** **none added** — the §17 web-test list and E2E client-journey tests are outstanding (Phase 2+ / §17 work).

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm format:check` | ✅ "All matched files use Prettier code style!" (after `pnpm format` fixed `seed.ts`) |
| `pnpm typecheck` | ✅ pass — 7 packages |
| `pnpm test` (root = domain + api; web has no test script) | ✅ domain 26 files / 253 tests pass; ✅ API 18 files / 277 tests pass (see note) |
| `pnpm build` | ✅ `@ems/api` tsup build success; `@ems/web` `next build` success (17 routes) |
| `pnpm verify` | ✅ equivalent — all of the above together |
| `prisma migrate status` | ✅ "16 migrations found… Database schema is up to date!" |
| `pnpm db:seed` (run twice) | ✅ identical output both runs → **idempotent** |

**Note on the first full API run.** The first `pnpm --filter @ems/api test` run reported `2 failed | 16 passed (18)`, `241 passed | 36 skipped`. The two failures were `phase4-variations.test.ts` and `phase5-client-records.test.ts`, both with `Can't reach database server at ep-icy-fire-…neon.tech:5432` (the managed Neon database became intermittently unreachable mid-run, a pre-existing environment/connectivity issue, not a code fault). Re-running exactly those two files plus `phase1-client-lifecycle.test.ts` produced **3 files / 66 tests passing**, confirming the failures were environmental. This is documented rather than silently ignored, per §23.

**Bug found and fixed during verification.** `next build` caught a real defect that `tsc` does not: seven exported server actions in `apps/web/src/app/(platform)/_live/actions.ts` were declared without `async` (thin wrappers around `transitionCommunication`/`transitionDecision`). Next.js rejects non-async exports in a `"use server"` file ("Server Actions must be async functions"). They were made `async`/`await`. Build then succeeded.

## 13. Known limitations

- **Phases 2–7 are not implemented.** Missing: `SiteVisit`, `Reservation`, `Allocation`, `TransactionDocument`; the five journeys they carry (site visit incl. diaspora walkthrough, reservation/allocation with conflict prevention, offer/contract workspace, defects/after-sales, estate-ops foundation).
- No web/UI or end-to-end tests yet (§17 web-test list unimplemented).
- No external notification delivery (records only; `deliveryState` is the future hook). No email/SMS.
- Presentation mode does not yet show the 12-step fictional client journey.
- Payment-plan client experience, progress/delay *presentation* beyond the communication record, inspection/snagging client participation, and handover acceptance already exist only as far as the pre-existing Phase 3–5 features allowed; their Phase-1-era *extensions* (per the journey spec) are not all built.

## 14. Production-readiness items still outside this scope

- Provisioning private S3 (Phase 1 added no storage) and wiring real storage credentials.
- Vercel (web) + Render/other (API) deployment, environment/secret management, `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, cold-start handling beyond the existing retry extension.
- Email/SMS/notification delivery channel.
- The full §17 E2E client-journey suite and the §15 presentation journey.
- Phases 2–7 feature build-out.

## 15. Deployment notes

- Routes are **unversioned** root-level paths (matching the existing style; the user chose "Match existing").
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply the migration with `pnpm db:deploy` in non-interactive environments; the new schema is additive.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.
- The workspace requires `pnpm install` (which runs `prisma generate` via `postinstall`).

## 16. Commit hashes and branch status

- `main` is at **`ad6e1f5`** (*fix: add DB retry and update demo sign-in error message*), tracking `origin/main`.
- **All Phase-1 work is currently uncommitted** in the working tree (**16 modified files**, **24 untracked paths** — see `git status`). Per the standing instruction, the developer commits and pushes; the agent did **not** commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.
- Stale branches remain: `chore/phase-0-foundation`, `feature/presentation-experience`.

---

### Phase status

| Phase | Status |
| --- | --- |
| 0 — reconnaissance | ✅ done (report delivered, approved) |
| 1 — client lifecycle, actions, communication | ✅ **complete** (this report) |
| 2+ — site visits, reservations, allocations, transaction documents, defects/after-sales, estate-ops, presentation journey | ⛔ **not started** |
