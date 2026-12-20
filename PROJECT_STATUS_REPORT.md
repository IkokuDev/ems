# Estate Developer–Client Platform — Project Status Report

**Prepared:** 2026-12-20
**Repository:** `/home/Sarugami/Documents/EMS` — `github.com/IkokuDev/ems.git`, branch `main`
**Current commit:** `ad6e1f5` — *fix: add DB retry and update demo sign-in error message*
**Working tree:** clean; `main` is level with `origin/main`

---

## 1. Executive summary

The Estate Developer–Client Platform is a **multi-tenant development-operations system** for estate-development organisations and the clients they serve. It replaces the spreadsheets, email, WhatsApp threads, shared drives, and paper files an estate developer currently relies on with a single structured source of truth — one record set that is then projected differently to executives, project teams, finance, field staff, and, most importantly, the client.

The **entire planned MVP has been implemented**. Phases 0 through 6 are complete: the repository and delivery foundation, the presentation experience, the organisation and project portfolio, delivery control (structure, schedule, dependencies, site updates, documents, audit trail), reporting and financial checkpoints (budgets, cost entries, payment plan, variations, reports, portfolio summaries), and the focused client portal (stakeholder register, portal projection, payment ledger, issues, inspections, handover). Phase 6 added no product surface; it delivered the seed/demo dataset, an authorisation review, CI hardening, request-correlated error responses, and the deployment runbooks.

The current posture is **"complete and locally demonstrated, not yet hosted."** The application runs end to end against a managed Neon PostgreSQL database with a one-click demo sign-in, was personally audited by you, and the issues found in that audit have been resolved. What remains is **release engineering**: hosting the web application and API, provisioning object storage for an environment, and closing the production-readiness items that the product brief explicitly defers until real customer data is at stake (password reset, MFA, rate limiting, malware scanning, and end-to-end test coverage).

At a glance:

| Dimension | Value |
| --- | --- |
| Workspaces | 2 apps (`web`, `api`) + 5 packages (`config`, `domain`, `db`, `storage`, `ui`) |
| API route modules | 23 (auth, organisations, members, invitations, projects, structure, schedule, site updates, budgets, cost entries, payment plan, variations, reports, report templates, documents, stakeholders, client issues, inspections, handover, portal, portfolio, audit, health) |
| Web pages | 24 (landing, sign-in, invitation accept, and the authenticated platform) |
| Data model | 30 Prisma models, 34 enums, 15 migrations |
| Authorisation | 24 permissions across 7 roles |
| Audit vocabulary | 90 actions across 27 entity types |
| Tests | 37 files, 444 test cases (API integration + domain unit) |
| CI | GitHub Actions: install → generate → migrate → lint → format → typecheck → test → build, against a live Postgres 16 service |

---

## 2. What this application is

Estate development is normally run across disconnected tools. The consequence is weak visibility into project status, unclear responsibility, delayed reporting, fragmented client communication, and — worst of all — limited evidence of progress. The platform attacks that by creating one structured record set that is **entered once and presented many times**.

The product brief frames the core idea as **"one record, many views."** Data is captured once by the organisation and then surfaces differently to leadership, project teams, finance, sales, and clients through secure, permissioned views. The client experience is not a separate system; it is a **projection** of the organisation's internal records, filtered to exactly what has been explicitly shared.

It is deliberately **not** a public property marketplace, not a social network, and not an accounting system. It is an operational coordination platform for developers running multiple active projects.

### What it was meant to capture

The MVP objective was to let a pilot organisation manage its people, projects, assignments, schedules, documents, financial checkpoints, reports, and selected client updates in one system. Concretely, the MVP scope was defined in seven areas:

1. **Organisations and access** — organisation registration and profile, user invitations, departments and teams, role-based access control, project assignments, external stakeholder access, and activity/audit history.
2. **Project portfolio** — project creation and editing, type and status, location and map coordinates, health indicator, start/target dates, project manager and team, phases/buildings/units/assets, and a portfolio-level dashboard.
3. **Schedule and task management** — milestones, tasks and sub-tasks, ownership, dependencies, planned/actual dates, overdue work, delay reasons, and escalation/status history.
4. **Documents and approvals** — project document storage, metadata, version tracking, approval status, expiry dates, document permissions, and links to projects, phases, units, tasks, and stakeholders.
5. **Site updates and reporting** — a mobile-friendly site-update form, progress notes, photo uploads, optional location/timestamp metadata, weekly project reports, monthly portfolio reports, cost/budget summaries, risk/issue summaries, and report approval/sharing.
6. **Financial checkpoints** — approved budget, budget categories, committed costs, actual cost entries, payment milestones, client payment records, variations/change orders, forecast cost-to-complete, and a high-level project financial status. (Explicitly *not* an accounting replacement.)
7. **Focused client portal** — secure invitation and authentication, project/unit association, approved progress updates, shared documents, a payment ledger and receipts, questions and issue tracking, inspection/snagging records, and a handover checklist.

### Who it serves

**Internal users:** organisation administrators, executives and portfolio managers, project managers, site/construction staff, finance/procurement, sales/client-service, legal/compliance/approvals, and facility/estate-management staff.

**External users:** individual and off-plan homebuyers, property investors, diaspora buyers, corporate/institutional buyers, custom-build clients, landowners and development partners, government/public-institution partners, and contractors, consultants, suppliers, and agents.

The governing rule for external users is stated plainly in the brief: they may access **only** records explicitly shared with them through a controlled relationship or portal invitation.

### Explicitly out of scope for the first release

To keep the MVP focused, these were deferred: a public property marketplace, a general-purpose social network, a full accounting replacement, a quantity-surveying/estimating suite, automated title verification, a property valuation engine, investment-return guarantees, a universal facility-management suite, unrestricted cross-organisation messaging, and native mobile apps. The architecture is intended to add these later as modules, integrations, or separate bounded services **without a rewrite**.

---

## 3. Architecture and technology

### Services and boundary discipline

The system is a **pnpm-workspace monorepo**. Two deployable services sit behind a strict separation-of-concerns rule:

| Surface | Location | Responsibility |
| --- | --- | --- |
| Web | `apps/web` | Next.js 15 (App Router) UI, dashboards, client portal. Consumes the API over HTTP only. |
| API | `apps/api` | Fastify. Owns domain operations, validation, authorisation, database access, S3 signing, and audit. |

The rule is absolute: **the web application must never be the only copy of a permission rule, and must never talk to the database or S3 directly.** Only the API reads database credentials.

Shared packages:

| Package | Purpose |
| --- | --- |
| `@ems/config` | Shared tsconfig presets and Zod environment schemas. |
| `@ems/domain` | Framework-agnostic domain logic — the permission catalogue, tenancy guards, and every derived calculation (deadlines, budgets, payment positions, variations, reports, portfolio roll-ups, portal projections). |
| `@ems/db` | Prisma schema, generated client, migrations, seed, and repository modules. |
| `@ems/storage` | Server-only S3 client and presigned-URL helpers. |
| `@ems/ui` | Shared React design-system components. |

### Technology stack

- **Frontend:** Next.js 15 (App Router), React, TypeScript (strict), Tailwind CSS, Zod for boundary validation.
- **Backend:** Fastify, TypeScript, Zod.
- **Data:** PostgreSQL (managed on **Neon**), Prisma 6.
- **Storage:** private **AWS S3**, presigned URLs only (no public objects).
- **Auth:** Auth.js (NextAuth v5) credentials provider in the web app, paired with API-issued/verified HS256 JWTs.
- **Quality:** ESLint, Prettier, Vitest, GitHub Actions CI.
- **Hosting target:** web → Vercel, API → Render, PostgreSQL → Neon (runbooks under `docs/deployment/`).

### Authentication and authorisation

Identity and authorisation are deliberately separated, and the split runs along the service boundary:

- The **API** issues an HS256 JWT signed with `AUTH_SECRET` (issuer `ems-api`, audience `ems-web`, TTL 12 hours). It verifies this token on every protected request; there is no second session store. Passwords are hashed with Node's built-in `scrypt`.
- The **web app** holds the API token inside the encrypted Auth.js session cookie and forwards it as a bearer token. The browser never receives an API token it can repurpose.
- **Authorisation is entirely server-side in the API.** Every route names the permission it requires; the role→permission catalogue lives in `packages/domain`. Hiding a button or nav link is treated as a convenience, **never** as a guard.
- The requested organisation (`X-Organisation-Id`) is a *request*, validated against the caller's memberships — never a trusted fact.

`AUTH_SECRET` is the one shared value: the API signs the token with it, and the web app encrypts the session cookie with the same value. Nothing else crosses over — the web project must never receive `DATABASE_URL` or AWS credentials.

---

## 4. Multi-tenancy and security model

The application was designed as multi-tenant from the beginning. **Organisation is the tenant boundary.** Every tenant-owned record is scoped to an `organisationId` either directly or through a securely enforced chain (for example `Budget → Project → Organisation`). `User` is the only system-level entity.

Enforcement rules:

- Every organisation-owned query is scoped to the current organisation.
- An organisation id supplied by the browser is never trusted without validating membership.
- Every protected read and mutation performs a server-side permission check.
- Identifiers are opaque `cuid`s, so nothing is guessable by sequence.
- Cross-organisation access is **proven impossible by tests** — a foreign tenant's record returns **404**, not 403, so existence is never leaked.

The permission model is a closed catalogue of **24 permissions** across **7 roles**:

| Role | Effective authority |
| --- | --- |
| `OWNER` | All 24 permissions. |
| `ADMIN` | All except `organisation:delete`. |
| `MANAGER` | Read + manage across projects, documents, finance, reports, site updates, clients, and audit; no organisation delete, no member management beyond invite. |
| `MEMBER` | Read organisation/members/projects/documents/reports/site updates; create site updates and upload documents. |
| `VIEWER` | Read-only: `organisation:read`, `project:read`, `document:read`, `report:read`. |
| `CLIENT` | **`portal:read` only.** Reaches its own records exclusively through the portal projection. |
| `CONTRACTOR` | `project:read`, `document:read/upload`, `site_update:read/create`. |

The `CLIENT` role holding *only* `portal:read` is a deliberate hardening decision: granting the internal read permissions would expose the organisation-wide registers, so they are withheld and the client reaches records solely through the shared projection.

### Error and validation discipline

The API applies a consistent, testable ordering: Zod validation first (**400**), then domain invariants (`DomainRuleError` → **422** `domain_rule_violation`), then API cross-reference failures (**422** `invalid_reference`); Prisma `P2002` uniqueness → **409**, `P2025` not-found → **404**. Errors echo a `requestId` for correlation.

### Storage security

S3 objects are private (Block Public Access on, encryption at rest, versioning for documents). Object keys are tenant-prefixed as `org/{organisationId}/{scope}/{id}-{name}`. Credentials never reach the browser — only short-lived (default 300s) presigned `PUT`/`GET` URLs do, issued only after an authorisation check and validation of size, MIME type, extension, and ownership. Document metadata lives in PostgreSQL.

---

## 5. What has been built — by phase

### Phase 0 — repository and delivery foundation

The pnpm monorepo, Next.js and TypeScript strict configuration, Tailwind design system, Prisma schema and connection, authentication, organisation membership and permissions, and the CI pipeline. Internal packages are consumed as TypeScript source.

### Phase 1 — the presentation experience

A demonstration build that runs with **safe fictional demo data** and no database or production credentials, showing a visible "Presentation mode" banner. It covers the landing page, dashboard, project portfolio, project detail and timeline, team, progress, reports, and a client-portal preview.

### Phase 2 — organisation and project portfolio

Organisation settings, staff directory, roles and invitations, project CRUD, project locations, project teams, and the portfolio dashboard. From here `NEXT_PUBLIC_APP_MODE=live` renders real organisation data from the API and Neon, while `presentation` continues to render demo data, so the two paths **never mix**.

### Phase 3 — delivery control

- **Delivery structure:** phases, buildings, units, and assets per project, scoped through the owning project's organisation.
- **Delivery schedule:** milestones (optionally weighted, optionally phase-linked) and tasks (optionally assigned to a member).
- **Dependencies and deadlines:** finish-to-start task dependencies, with deadlines *derived on read* in a single domain function (`summariseDeadline`) so the API and UI always agree. States in precedence order: Done, Overdue, Blocked, Due soon, On track, Unscheduled.
- **Site updates:** progress notes with weather, workforce, progress percentage, and a distinct client-sharing action with its own audit event.
- **Document register:** documents, numbered versions, and recorded approvals, with links to projects, phases, units, tasks, and stakeholders, plus presigned upload/download routes and client sharing.
- **Audit trail:** every write across the platform records an append-only audit event (no update or delete path), exposed as a filterable, paginated activity log gated by `audit:read`.

### Phase 4 — reporting and financial checkpoints

- **Project budget:** at most one live budget per project (enforced by a partial unique index, not just the route); draft until approved, then frozen; category lines with positive amounts; totals rounded to two decimals.
- **Cost entries:** committed and actual costs as separate additive buckets, read against the budget to produce a financial position (total cost and remaining, which may be negative to surface overspend).
- **Payment plan:** scheduled instalments and payments received; settlement is *derived, never stored* (`summarisePaymentPlan`), so the schedule and the money can never disagree.
- **Variations:** change orders with a fixed lifecycle (Draft → Submitted → Approved/Rejected); only approved variations move the contract; the revised contract value is the base budget plus the net approved change.
- **Report templates and generated reports:** organisation-wide reusable templates and project reports with a Draft → Approved → Shared lifecycle; an approved report is a frozen snapshot and cannot be shared with a client until approved.
- **Portfolio financial summaries:** a per-project financial roll-up with a column total, composed in `packages/domain/src/portfolio.ts` so there is a single definition of each figure and the totals equal the sum of the rows.

### Phase 5 — focused client portal

- **Stakeholder register and client access:** a first-class person↔organisation relationship, typed and tied to a project and optionally a unit; portal access is a **separate, explicit grant**, not a property of the relationship.
- **Client portal:** the controlled projection a client sees — only their own active, granted projects, and within a project only site updates marked `sharedWithClient` and reports that are both shared and `SHARED`. The projection rules live in `packages/domain` so the UI and API agree on exactly what "shared" means.
- **Client payment ledger:** the client's own money view, built on the *same* payment arithmetic as the internal finance screens.
- **Questions and issues:** client issues scoped to a stakeholder relationship, with staff answer/status/removal paths.
- **Inspections and handover:** inspection records (a `COMPLETED` inspection cannot leave open snags) and an ordered handover checklist with a derived roll-up that excludes `NOT_APPLICABLE` steps from the denominator.
- **Shared documents:** documents the organisation has explicitly shared, served through the portal projection.

### Phase 6 — hardening and release readiness

No new product surface. It delivered the **seed and demo dataset**, an **authorisation review**, **CI hardening**, **request-correlated error responses**, and the **deployment runbooks** under `docs/deployment/`.

---

## 6. Current state in detail

### API surface

23 route modules covering: authentication, organisation, staff/members, invitations, projects, project team, delivery structure, delivery schedule, site updates, budgets, cost entries, payment plan, variations, report templates, reports, documents, client register (stakeholders), client issues, inspections, handover, client portal, portfolio, audit, and health. Every protected route requires a bearer token plus the caller's organisation (`X-Organisation-Id`), validated against their memberships.

### Web surface

24 pages: a public landing page, `/sign-in`, the public `/invitations/accept` flow, and the authenticated platform — dashboard, projects, project detail with structure/schedule/site-updates/finance (budget, payments, variations)/reports/documents/client-relations, plus portfolio-level reports, documents, clients, portal, team, activity, and settings. Each live view resolves the session server-side, asks the API for data, and hides controls the viewer's role cannot use — while relying on the API to enforce the permission independently.

### Data model

30 Prisma models and 34 enums across 15 migrations (ending `20261219182634_phase3_documents_and_approvals`). Eight models carry `organisationId` directly (Organisation, OrganisationMembership, Invitation, Project, AuditEvent, ReportTemplate, Stakeholder, Document); everything else is scoped through a securely enforced chain.

### Quality and testing

Vitest, with **37 test files and 444 test cases** — 17 API integration files (including document and multi-tenant isolation suites) and 20 domain unit files. Integration tests run one file at a time against a live database; the CI workflow provisions Postgres 16, generates the Prisma client, applies migrations, then runs lint, format check, typecheck, tests, and build.

### Demo access

`pnpm db:seed` creates one fictional organisation, "Demo Development Co.", with one account per role (owner, admin, manager, member, viewer, contractor, client), all sharing a demo password. With `DEMO_LOGIN=1` in `apps/web/.env.local`, `/sign-in` shows a one-click button per account. The flag is **off by default** and the buttons appear only in live mode, so no deployed environment exposes a password-free entry point. The `client@example.com` account is a stakeholder on "Marine Drive Estate" with portal access granted, so the client portal — including shared documents — can be exercised end to end.

### Work completed in the most recent session

- **One-click demo sign-in** for all seven roles, resolving the demo password server-side so it is never sent to the browser, gated by the server-only `DEMO_LOGIN` flag.
- **Audit fixes.** The demo sign-in failure and the Reports-section `ApiErrorServer` were traced to a **single root cause** — Neon's pooled endpoint returning `P1001 Can't reach database server` on a cold start. Fixed by adding a Prisma query extension in `packages/db/src/client.ts` that retries transient connection failures (retryable Prisma codes P1001/P1002/P1017/P2024, plus message-matched `PrismaClientInitializationError` for a cold database) with exponential backoff, up to four attempts. Verified deterministically against an unreachable host and in a real cold sign-in (200 in ~11s), then swept the previously failing endpoints. The misleading "has the demo dataset been seeded?" message was replaced.
- **Two structural fixes surfaced during the audit:** moving `SignInState`/`EMPTY_SIGN_IN_STATE` out of the `"use server"` action file (Next.js allows a server-action module to export only async functions), and extracting the nav arrays out of the `"use client"` shell component into `components/nav.ts` (a server layout was receiving client-reference proxies, causing `LIVE_NAV.filter is not a function`).
- **AWS Agent Toolkit / Vercel setup** were attempted but not completed: the AWS sign-in was blocked by local connectivity, and the Vercel setup was halted by request. The repo is clean and fully pushed, ready to deploy from git if resumed.

---

## 7. What is left to do

The **product surface for the MVP is complete.** What remains is release engineering and the production-readiness items the brief explicitly defers.

### A. Hosting and environment (the immediate next step)

1. **Deploy the web app to Vercel** — root directory `apps/web`, install/build commands per `docs/deployment/vercel.md`, Node 22.x, with `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_MODE`, and (live mode only) `AUTH_SECRET`. The web project must never receive `DATABASE_URL` or AWS credentials.
2. **Deploy the API to Render** — build command runs `pnpm db:generate` (because `@prisma/client` is external to the tsup bundle), start command `node apps/api/dist/index.js`, health check `/health`, with the pooled/direct Neon URLs, `AUTH_SECRET` shared with the web app, `API_CORS_ORIGINS` set to the exact Vercel origin (**no `*`**), and the AWS variables.
3. **Run migrations as a release step** (`pnpm db:deploy`), not at container start.
4. **Verify `AUTH_SECRET` matches on both services** — it is the single shared value; if they differ, sign-in fails.

### B. Object storage

Provision a **private S3 bucket per environment** and supply the four API variables (`AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`). No code change is required to switch from unconfigured to configured. Until a bucket is set for an environment, the document register still works and only the URL-signing routes report storage unavailable (`503 storage_unavailable`). Before production, add malware scanning and lifecycle policies.

### C. Production-readiness items (deferred by design)

- **Password reset and multi-factor authentication** — both still open, both required before handling real customer data. The credentials provider already isolates this: adding either flow does not change the API token contract.
- **Rate limiting** on authentication, invitations, uploads, and public-facing endpoints is called for in the brief and is **not yet implemented** (no rate-limit plugin in the API).
- **Observability and email** — `SENTRY_DSN`, `EMAIL_FROM`, and `EMAIL_PROVIDER_API_KEY` are named as optional env vars in the brief but **no Sentry or email integration is implemented**.
- **Formal security review** before production, given the sensitivity of identity, financial, contractual, property, and project data.
- **License** — needs to be added before the first public release.

### D. Neon cold-start and demo reliability

Neon suspends an idle compute to zero after a few idle minutes and wakes it on the next connection; the wake is a "cold start" that can surface as `P1001 Can't reach database server`. A cold database reaches Prisma as a `PrismaClientInitializationError` with no Prisma code, which is why matching on the message pattern matters. This is now **mitigated in code** by the retry extension: the first request after a cold start retries transparently and succeeds rather than showing a 500. For a client presentation, a single warm-up call before the audience arrives removes the multi-second first-response delay; for production, consider disabling scale-to-zero on the production branch or accepting the retry-masked cost.

### E. Test coverage gaps

- **No tests exist in `packages/storage`, `packages/db`, or `apps/web`.** The domain and API layers are well covered (444 cases), but storage signing and repository scoping have no direct unit coverage.
- **No end-to-end tests yet**, though the testing strategy names the critical journeys to prioritise: create organisation and invite a user; create a project and assign staff; create a milestone and task; upload and share a document; submit a site update; generate a report; invite a client and verify restricted access; and confirm one organisation cannot reach another's data.

### F. Cosmetic / housekeeping

- Set `NEXT_PUBLIC_APP_MODE=presentation` for a demo deployment (no secrets needed) or `live` for a real one.
- Keep `DEMO_LOGIN` off (or absent) in every deployed environment; it exists only for local demonstration.
- Two long-lived branches remain alongside `main`: `chore/phase-0-foundation` and `feature/presentation-experience` — both already merged in spirit; consider pruning them.

---

## 8. Risks and open decisions

| Item | Status | Note |
| --- | --- | --- |
| Neon cold start | **Mitigated** in code (retry extension) | Consider disabling scale-to-zero for production. |
| Password reset / MFA | **Open** | Required before real customer data. |
| Rate limiting | **Not implemented** | Called for by the brief. |
| Malware scanning / S3 lifecycle | **Not implemented** | Recommended before production rollout. |
| Observability / email | **Not implemented** | Optional env vars reserved. |
| E2E + storage/db/web tests | **Not implemented** | Domain + API well covered. |
| S3 provisioning per environment | **Pending** | Register usable without it; only signing routes degrade to 503. |
| Hosting (Vercel + Render) | **Pending** | Repo is clean and ready to deploy from git. |
| Formal security review | **Pending** | Required before production. |

---

## 9. How to run it today

```bash
pnpm install        # install all workspaces and generate the Prisma client
neon deploy         # apply neon.ts and pull the branch's env vars
pnpm db:generate    # prisma generate
pnpm db:migrate     # prisma migrate dev (needs DATABASE_URL_UNPOOLED)
pnpm db:seed        # seed the demo organisation and accounts
pnpm dev            # web on :3000, api on :4000
pnpm verify         # lint + format:check + typecheck + test + build
```

Health checks: `GET http://localhost:4000/health` (API liveness), `GET http://localhost:4000/health/ready` (readiness, includes the database), and `GET http://localhost:3000/api/health` (web).

To explore the whole application locally without typing credentials, set `DEMO_LOGIN=1` in `apps/web/.env.local` and use the one-click buttons on `/sign-in`.

---

## 10. Bottom line

The MVP the brief set out to build **is built** — all seven scope areas, all six phases, with a server-authorised multi-tenant core, a test suite that proves cross-organisation isolation, and a client portal that can only ever show what has been explicitly shared. The remaining work is not product work; it is the deliberate, well-understood gap between "works on my machine against a real database" and "safely serving real customers": host it, give it a bucket, add the identity hardening (reset, MFA, rate limits), add the end-to-end tests, and hold the security review the brief requires before real data touches it.
