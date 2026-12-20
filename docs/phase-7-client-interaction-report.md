# Phase 7 — Client Interaction Expansion: Final Report

**Scope of this report:** the "complete client-interaction expansion" for the Estate Developer–Client Platform (`/home/Sarugami/Documents/EMS`). The expansion is specified across Phases 0–7. **All eight phases are now implemented.** This report covers **Phase 7 ("presentation completion and release verification")** and is the final report in the series, written after the Phase 6 report (`docs/phase-6-client-interaction-report.md`). Per the instruction *"Do not describe the work as complete if any required phase is missing,"* the one requirement that is **not** fully met is the §17 web/end-to-end test coverage; it is marked as such in items 11 and 13.

- Repository: `https://github.com/IkokuDev/ems.git`
- Branch: `main`
- Date: 2026-12-21

---

## 1. Summary of the expansion

The expansion is *additive*: it **preserves the existing internal operating system and extends the client side around it.** Phases 1–6 built the client lifecycle, the enquiry-to-handover transaction workspace, construction participation, after-sales defects, and the estate-operations foundation. Phase 7 adds **no new domain model, no new API route, and no new migration.** It completes the **presentation experience** so the whole journey is demonstrable end-to-end with fictional data, and it performs the **release verification** the specification asks for.

Phase 7 delivers:

- **A complete twelve-step fictional client journey in presentation mode.** The specification's 12-step journey (prospect qualified → site visit → reservation → document requested → deposit → construction milestone → delay notice with a revised date → variation decision → inspection scheduled → snags recorded and resolved → handover completed → post-handover defect reported and resolved) is now rendered twice for every step — once from the **internal developer's side** and once from the **client portal** — so the separation between the two is visible.
- **An internal client-relations dashboard** (`/projects/[projectId]/client-relations`) — the developer-side presentation of the journey: a demo-client switcher, the twelve steps with each step's internal view, the full communication timeline (including internal-only notes), the action centre, the reservation, the payment ledger, the document checklist, delay notices, decisions and variations, inspections, snags, handover, defect reports, service requests and charges, estate announcements, estate assets, the management transfer, and an explicit **"what the client can never see"** summary.
- **An extended client portal** (`/portal`) — the client-side presentation of the same journey: the buyer journey (client view only), the action centre, the reservation, shared messages, delay notices, decisions and variations, the payment ledger, shared documents, approved progress updates, questions and issues, inspections, the document checklist, snags, handover, defect reports, service requests and charges, announcements, and the **shared** estate assets only.
- **Reusable presentation components** (`apps/web/src/components/client-journey.tsx`) shared by both surfaces, so a section renders exactly the records it is handed and *whose* records are visible is decided only by the data selectors.
- **Release verification:** the full quality gate, a security review, and a mobile/desktop visual review, all recorded in this report.

## 2. Existing features preserved

- **No existing domain model, API route, permission, audit event, or migration changed.** Phase 7 is presentation-only. Every Phase-1–6 workflow and every pre-existing internal workflow still runs and passes its suite.
- **Presentation mode and live mode remain separate.** `NEXT_PUBLIC_APP_MODE` still selects the branch; `presentation` renders demo data and `live` reads the API/database. The two paths never mix. No live page was converted to demo data and no demo page was wired to the API.
- **The `CLIENT` role is unchanged** (`["portal:read"]`), and no role was weakened.
- **The one-click demo authentication is unchanged** and still gated by `webServerEnv.DEMO_LOGIN`; Phase 7 did not make it look like production authentication (per §15).
- **No real client document, credential, signed URL, or production connection is involved.** The presentation surfaces import no API client and call no `fetch`; all data comes from `apps/web/src/demo/`.

## 3. New client-facing features

The client portal preview (`/portal`) — switching between fictional demo clients — now presents the complete journey in one controlled view:

- **Your buyer journey** — the twelve steps rendered from the **client** perspective only (no internal view).
- **Action centre** — the client's outstanding and completed actions (confirm identity, decide on the kitchen variation, pay an instalment, confirm handover, respond to a defect, etc.).
- **Your reservation** — the reserved unit, status, and reservation reference.
- **Messages from the team** — only communications with `sharedWithClient: true`; internal-only notes are never listed.
- **Delay notices** — the notice with its original and revised dates and the reason.
- **Decisions and variations** — the presented decision (with its options) and the decided decision, plus the related variations and their approval state.
- **Payment ledger** and **Shared documents** — the client's own scheduled instalments and payments, and only documents shared with them.
- **Approved progress updates** — only updates marked visible to the client; draft updates are never shown.
- **Questions and issues**, **Inspections**, **Document checklist**, **Snags**, **Handover checklist**, **Defect reports**.
- **Service requests** and **Service charges** — the client's own rows only.
- **Estate announcements** — published notices only.
- **Shared estate assets** — the estate's shared facilities only; **another unit's private asset is never shown** (see item 4, security fix).

The portal continues to be a **read-only presentation**; the interactive client controls (raise/cancel a request, acknowledge a document, respond to a decision, …) are documented in the Phase 1–6 reports and live behind the API.

## 4. New internal staff features

The internal client-relations dashboard (`/projects/[projectId]/client-relations`) is the developer-side counterpart:

- A **demo-client switcher** strip listing the project's fictional clients, so cross-client isolation is directly demonstrable.
- The **twelve-step journey** with each step's **internal view** and its **client view** side by side, plus links to the relevant internal page and the corresponding client-portal anchor.
- The **full communication timeline** (staff view) — every entry, with internal-only entries carrying an amber **"Internal only — never shown to the client"** badge.
- The **action centre**, **reservation**, **payment ledger**, **document checklist**, **delay notices**, **decisions and variations**, **inspections**, **snags**, **handover checklist**, **defect reports**, **service requests**, **service charges**, **estate announcements**, and **estate assets** (including the private household asset, which *is* visible internally), and the **management transfer** with its checklist.
- A final **"What the client can never see"** card (rendered with the `danger` badge tone) naming the four boundaries the specification requires: internal notes, organisation-wide financials, unrelated projects, and other clients.

Presentation-mode routes also gained an entry point: `/projects/[projectId]` now offers a **"Client journey"** action, and the landing page (`/`) lists both the **"Client journey (internal)"** and the **"Client portal preview"** views.

## 5. New API routes

**None.** Phase 7 adds, changes, and removes no API route. All client-interaction API routes are unchanged from Phases 1–6.

## 6. New database models and migrations

**None.** No Prisma model, enum, or migration was added or modified. The migration count remains **22**, the last being `20261220183232_phase6_estate_operations`.

## 7. Permission changes

**None.** The permission catalogue is unchanged. No permission was added, removed, or re-scoped in Phase 7.

## 8. Audit-event changes

**None.** The audit vocabulary is unchanged. Phase 7 writes no records and records no events — presentation mode never touches the database or the audit trail.

## 9. Storage changes

**None.** No new S3 objects, buckets, or signed-URL behaviour. Presentation mode reads only in-bundle demo data and never signs a URL.

## 10. Demo / presentation changes

- **New demo dataset — `apps/web/src/demo/journey.ts` (675 lines):** the fictional records the twelve-step journey renders. Counts: **12 journey steps**, **7 client actions**, **9 communications** (8 client-visible + **1 internal-only** note), **1 delay notice**, **2 variations** and **2 client decisions**, **3 snags**, **1 defect report**, **1 reservation**, **4 document-checklist items** (including one `superseded`), **3 service requests**, **3 estate announcements** (2 published + 1 draft), **2 service charges**, **4 estate assets** (3 shared + **1 private** to unit A-1204), and **2 management transfers**.
- **New types — `apps/web/src/demo/types.ts`:** `JourneyStep`, `ClientAction`, `ClientCommunication`, `DelayNotice`, `ClientDecision`/`ClientDecisionOption`, `Variation`, `Snag`, `DefectReport`, `Reservation`, `DocumentChecklistItem`, `ServiceRequestView`, `EstateAnnouncementView`, `ServiceChargeView`, `EstateAssetView`, `ManagementTransferView`, `HandoverAppointment`.
- **New selectors — `apps/web/src/demo/index.ts`:** `getJourney`, `getClientActions`, `getClientCommunications` (client-visible only) and `getClientCommunicationsAll` (staff view), `getClientDelayNotices`, `getClientDecisions`, `getClientVariations`, `getClientSnags`, `getClientDefects`, `getClientReservations`, `getClientDocumentChecklist`, `getClientServiceRequests`, `getClientServiceCharges`, `getEstateAnnouncements` (published only), `getEstateAssets`, **`getSharedEstateAssets`** (shared only), `getManagementTransfers`.
- **New shared components — `apps/web/src/components/client-journey.tsx`:** `JourneyOverview`, `ActionCentre`, `CommunicationTimeline`, `ReservationCard`, `DocumentChecklist`, `DelayNotices`, `Decisions`, `Snagging`, `Defects`, `ServiceRequests`, `EstateAnnouncements`, `ServiceCharges`, `EstateAssets`, `ManagementTransfers`.
- **New status pills — `apps/web/src/components/status-pill.tsx`:** eleven pills for the new view types (action, reservation, checklist, decision, snag, defect, service request, service charge, asset, management transfer, announcement).
- **Clear demo-data labels:** every presentation route renders the amber presentation-mode banner from `apps/web/src/components/demo-banner.tsx`; the client-relations and portal pages carry explicit "demo data" wording, and the internal view labels its internal-only note.
- **Security correction during the build:** the portal's estate-assets list initially used `getEstateAssets`, which leaked unit A-1204's **private** asset into a different client's portal. It was changed to `getSharedEstateAssets` (filters `asset.shared`), and the leak was re-tested and closed (see item 12).

## 11. Tests added

- **Domain (Vitest): none required, none added.** Phase 7 adds no domain behaviour. The existing suite remains **41 files / 447 tests, all passing.**
- **API (Vitest integration): none required, none added.** Phase 7 adds no API route. The API suite remains **23 files / 448 tests, all passing.**
- **Web tests and end-to-end tests: NOT added — outstanding.** The §17 web-test list (client overview loads; action centre displays actions; acknowledge a document; see an approved update; do not see a draft update; respond to a decision; confirm an inspection; report a defect; cannot access another client's unit; demo data renders in presentation mode) and the §17 end-to-end list (prospect→site visit; site visit→reservation; reservation→document checklist; payment/receipt visibility; progress update and delay notice; client variation decision; inspection and snagging; handover; post-handover defect; cross-tenant isolation) remain **unimplemented**. The `apps/web` package has **no test runner configured**, so this is a real outstanding item and the expansion cannot be described as *fully* test-complete. It is recorded as a known limitation (item 13).

The demo-data correctness that a web test would assert was instead verified manually against a running presentation-mode server (item 12).

## 12. Verification commands and results

| Command | Result |
| --- | --- |
| `pnpm format:check` | ✅ "All matched files use Prettier code style!" |
| `pnpm lint` (root `eslint .`) | ✅ pass |
| `pnpm typecheck` | ✅ pass — 7 packages, incl. `@ems/web` |
| `pnpm test` | ✅ domain **41 files / 447 tests**; API **23 files / 448 tests** — all passing |
| `pnpm build` | ✅ `@ems/api` tsup success; `@ems/web` `next build` "✓ Compiled successfully" (route table incl. `/portal` 3.39 kB and `/projects/[projectId]/client-relations` 13.5 kB) |
| `pnpm verify` (full gate) | ✅ **exit 0** (lint → format:check → typecheck → test → build) |

**Security review (§18).** A focused review of every presentation surface added in Phase 7, then a route/content check against a presentation-mode server on port 3200:

- The new presentation surfaces import **no** API client and call **no** `fetch`/`requireLiveSession`; they read only `@/demo` data, so they cannot reach production data, require no credentials, and sign no URLs.
- The demo dataset contains **no** secrets, tokens, or real domains; all names, amounts, and references are fictional.
- **Internal-note boundary:** `grep -c "INTERNAL — pricing floor"` returned **0** on `/portal` and **1** on `/projects/[projectId]/client-relations` — the internal note is visible only on the staff surface.
- **Cross-client asset boundary (fixed):** `/portal` no longer contains `Boundary wall (unit A-1204)` (**0**), while the internal page does (**1**) — a client cannot see another unit's private asset.
- **Demo authentication** remains gated by `DEMO_LOGIN`; Phase 7 did not weaken or productionise it.
- Result: **pass.**

**Visual review (mobile and desktop widths).** Reviewed the shell and the new pages for responsive behaviour:

- The application shell (`app-shell.tsx`) collapses the sidebar at `< lg` (`hidden … lg:flex`) and exposes a horizontally scrollable top nav for mobile (`overflow-x-auto … lg:hidden`); main content padding steps `px-4 → sm:px-6 → lg:px-8`.
- Every data table renders inside `overflow-x-auto` (`packages/ui/src/table.tsx`), so wide tables scroll rather than break the layout on narrow screens.
- The new journey sections use mobile-first stacking that expands at the small breakpoint (`grid gap-3 sm:grid-cols-2`, `grid gap-2 sm:grid-cols-3`) and `flex-wrap` for their header rows, so cards stack cleanly on a phone and lay out in columns on desktop.
- Route sweep (presentation mode): `/`, `/dashboard`, `/projects`, `/projects/prj_marine_drive`, `/projects/prj_marine_drive/timeline`, `/team`, `/progress`, `/reports`, `/portal`, `/projects/prj_marine_drive/client-relations` all returned **200** with the presentation banner present. Live-only routes (`/clients`, `/documents`, `/activity`, `/settings`, `/projects/…/estate-operations`) correctly **307**-redirect in presentation mode.
- Content check: `/portal` rendered all 13 expected journey sections; the internal dashboard rendered every section plus the internal note, the private asset, and the "what the client can never see" card.
- Result: **pass** — no layout defect found at either width.

## 13. Known limitations

- **Web and end-to-end tests are not implemented** (§17). `apps/web` has no test runner; the §17 web-test list and the §17 E2E list remain outstanding. This is the one specification requirement not fully met.
- Service-charge statements remain a **read model only** (no charge computation, interest, or reconciliation) — deliberate, from the Phase-6 foundation scope.
- No external notification delivery (records only); no email/SMS/WhatsApp/push.
- The presentation journey is **static** demo data: the client-side controls that a live client would use (raise a request, acknowledge a document, respond to a decision) are described but not interactive in presentation mode.
- `NEXT_PUBLIC_APP_MODE` defaults to `presentation` in `packages/config/src/env.ts`; a live deployment must set it to `live` explicitly (documented in `docs/deployment/`).

## 14. Production-readiness items still outside this scope

- Provisioning private S3 and wiring real storage credentials.
- Vercel (web) + Render (API) deployment, environment/secret management, and `AUTH_SECRET` parity between web and API.
- Managed Neon production database, connection pooling, and cold-start handling beyond the existing client retry extension.
- Email/SMS/notification delivery channel.
- The §17 **web and end-to-end test suites**.
- Any real customer data — none is present anywhere in the repository or the demo dataset.

## 15. Deployment notes

- Presentation mode requires **no** database and **no** production credentials; it can be deployed as a standalone demonstration.
- Routes are **unversioned** root-level paths (matching the existing style).
- `AUTH_SECRET` must be **identical** on web and API or session/permission resolution fails.
- Apply migrations with `pnpm db:deploy` in non-interactive environments; the schema is unchanged by Phase 7.
- Re-seeding is safe in the demo environment only; it writes the fictional dataset and is documented as not for production.

## 16. Commit hashes and branch status

- `main` is at **`0c4ca25`** (*feat(client-journey): add internal client journey and demo relations features*, 11 files, +2524/−8), whose tree includes the Phase-7 presentation work: `apps/web/src/demo/journey.ts`, the `demo/index.ts` and `demo/types.ts` extensions, `apps/web/src/components/client-journey.tsx`, the `status-pill.tsx` additions, the extended `/portal`, the new `/projects/[projectId]/client-relations` dashboard, and the landing-page and project-detail entry points. `main` tracks `origin/main`.
- After `0c4ca25` the only uncommitted change is this phase's documentation (the `README.md` status update and this report). **Per the standing instruction, the developer commits and pushes; the agent did not commit or push, and no `.env`, credentials, signed URLs, or real customer data were added.**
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
| 6 — estate operations foundation | ✅ **complete** (`docs/phase-6-client-interaction-report.md`) |
| 7 — presentation completion and release verification | ✅ **complete** (this report) — except the §17 web/E2E tests, which remain outstanding |
