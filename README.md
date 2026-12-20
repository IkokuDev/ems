# Estate Developer–Client Platform

A multi-tenant development operations platform for estate development organisations and their clients.

The platform helps developers manage projects, locations, phases, units, assets, staff, schedules, documents, financial checkpoints, reports, stakeholders, and client updates from one system. Clients receive a controlled view of the information relevant to their project, unit, contract, investment, or development relationship.

This repository contains the MVP foundation. The architecture should support expansion into client portals, asset operations, facilities management, partner collaboration, and a broader real-estate development network without requiring a rewrite of the core system.

## Product direction

Estate development is usually managed across spreadsheets, email, WhatsApp, paper files, shared drives, and disconnected systems. This creates weak visibility into project status, unclear responsibility, delayed reporting, fragmented client communication, and limited evidence of progress.

The platform creates a structured source of truth for development organisations. The organisation’s internal records produce the client experience through secure, permissioned views.

The first release is designed for developers with multiple active projects. It focuses on operational coordination before attempting to become a public property marketplace.

## MVP objective

Enable an estate development organisation to manage its people, projects, assignments, schedules, documents, financial checkpoints, reports, and selected client updates in one system.

The MVP should allow a pilot organisation to:

- Create an organisation and invite staff.
- Define teams, roles, and permissions.
- Create and manage multiple projects.
- Record project locations, phases, buildings, units, and assets.
- Assign staff to projects and tasks.
- Track milestones, dependencies, deadlines, and delays.
- Store project documents and approvals.
- Submit site progress updates with photos and notes.
- Track high-level budgets, commitments, payments, and variations.
- Generate weekly and monthly project reports.
- Share approved updates and documents with selected clients or stakeholders.

## Primary users

### Internal organisation users

- Organisation administrators.
- Executives and portfolio managers.
- Project managers.
- Site and construction staff.
- Finance and procurement staff.
- Sales and client-service staff.
- Legal, compliance, and approvals staff.
- Facility and estate-management staff.

### External users

- Individual homebuyers.
- Off-plan buyers.
- Property investors.
- Diaspora buyers.
- Corporate and institutional buyers.
- Custom-build clients.
- Landowners and development partners.
- Government and public-institution partners.
- Contractors, consultants, suppliers, and agents.

External users must only access records explicitly shared with them through a controlled relationship or portal invitation.

## MVP scope

### 1. Organisations and access

- Organisation registration.
- Organisation profile.
- User invitations.
- Departments and teams.
- Role-based access control.
- Project assignments.
- External stakeholder access.
- Activity and audit history.

### 2. Project portfolio

- Project creation and editing.
- Project type and status.
- Project location and map coordinates.
- Project health indicator.
- Start and target completion dates.
- Project manager and team.
- Phases, buildings, units, and assets.
- Portfolio-level dashboard.

### 3. Schedule and task management

- Milestones.
- Tasks and sub-tasks.
- Task ownership.
- Dependencies.
- Planned and actual dates.
- Overdue work.
- Delay reasons.
- Escalation and status history.

### 4. Documents and approvals

- Project document storage.
- Document metadata.
- Version tracking.
- Approval status.
- Expiry dates.
- Document permissions.
- Links to projects, phases, units, tasks, and stakeholders.

### 5. Site updates and reporting

- Mobile-friendly site update form.
- Progress notes.
- Photo uploads.
- Optional location and timestamp metadata.
- Weekly project report.
- Monthly portfolio report.
- Cost and budget summary.
- Risk and issue summary.
- Report approval and sharing.

### 6. Financial checkpoints

The MVP is not a replacement for a full accounting system. It provides project-level commercial visibility.

- Approved budget.
- Budget categories.
- Committed costs.
- Actual cost entries.
- Payment milestones.
- Client payment records.
- Variations and change orders.
- Forecast cost to complete.
- High-level project financial status.

### 7. Focused client portal

- Secure invitation and authentication.
- Project or unit association.
- Approved progress updates.
- Shared documents.
- Payment ledger and receipts.
- Questions and issue tracking.
- Inspection or snagging records where relevant.
- Handover checklist where relevant.

## Out of scope for the first release

The following should not delay the MVP:

- Public property marketplace.
- General-purpose social network.
- Full accounting replacement.
- Full quantity-surveying or construction-estimating suite.
- Automated title verification.
- Property valuation engine.
- Investment-return guarantees.
- Universal facility-management suite.
- Unrestricted cross-organisation messaging.
- Native mobile applications before the web workflow is proven.

These may be added later through modules, integrations, or separate bounded services.

## Technology stack

### Application

- **Next.js** with the App Router.
- **TypeScript** with strict type checking.
- **Tailwind CSS** for styling.
- **React** for UI components.
- **Zod** for runtime validation at application boundaries.

### Data and storage

- **PostgreSQL** as the primary relational database.
- **Prisma** as the initial ORM and migration tool, unless the team explicitly chooses an alternative before implementation begins.
- **AWS S3** for secure object storage of documents, images, reports, and site evidence.
- S3 objects must not be publicly readable by default.
- Use short-lived signed URLs for authorised uploads and downloads.

### Authentication and authorisation

Use a production-suitable authentication provider or implementation that supports:

- Secure sessions.
- Organisation membership.
- Invitations.
- Password reset or a supported passwordless flow.
- Multi-factor authentication readiness.
- Session revocation.
- Role and permission enforcement.

Authentication identifies the user. Application-level authorisation must determine which organisation, project, asset, document, financial record, or client relationship the user may access.

### Development and quality

- ESLint.
- Prettier.
- TypeScript strict mode.
- Unit tests for domain logic and permission rules.
- Integration tests for database-backed workflows.
- End-to-end tests for critical user journeys.
- CI checks for linting, formatting, type checking, tests, and migrations.

## Suggested repository structure

```text
.
├── app/                         # Next.js routes, layouts, and server actions
│   ├── (auth)/                  # Authentication routes
│   ├── (dashboard)/             # Authenticated organisation experience
│   ├── portal/                  # Client and stakeholder portal
│   └── api/                     # Route handlers where required
├── components/                 # Shared UI components
├── features/                   # Feature-oriented application modules
│   ├── organisations/
│   ├── users/
│   ├── projects/
│   ├── schedules/
│   ├── documents/
│   ├── financials/
│   ├── reports/
│   └── stakeholders/
├── lib/                        # Infrastructure and shared utilities
│   ├── auth/
│   ├── db/
│   ├── s3/
│   ├── permissions/
│   ├── validation/
│   └── audit/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── public/                     # Non-sensitive static assets only
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── CONTRIBUTING.md
├── SECURITY.md
└── README.md
```

The exact structure may change during implementation. Feature boundaries and domain ownership should remain clear.

## Core domain model

The initial domain model should be relational and organisation-aware.

### Required entities

- `Organisation`
- `User`
- `OrganisationMembership`
- `Role`
- `Permission`
- `Department`
- `Project`
- `ProjectMembership`
- `ProjectPhase`
- `Building`
- `Unit`
- `Asset`
- `Task`
- `Milestone`
- `TaskDependency`
- `Stakeholder`
- `StakeholderRelationship`
- `Document`
- `DocumentVersion`
- `Approval`
- `SiteUpdate`
- `SiteUpdateMedia`
- `Budget`
- `BudgetLine`
- `CostEntry`
- `PaymentMilestone`
- `Payment`
- `Variation`
- `Report`
- `ReportRecipient`
- `Comment`
- `AuditEvent`
- `Invitation`

### Important modelling rules

1. Every tenant-owned record must be scoped to an `organisationId`, directly or through a securely enforced relationship.
2. Projects must support multiple phases.
3. A user may belong to multiple projects with different roles and authority levels.
4. A stakeholder may be connected to multiple projects and units.
5. Documents must be linked to the records they describe.
6. Financial visibility must be permissioned separately from ordinary project visibility.
7. Audit events must record important create, update, delete, approval, sharing, and permission changes.
8. Deleting business records should normally use soft deletion or archival rather than destructive deletion.
9. Dates should be stored in UTC and rendered in the user’s selected timezone.
10. Status histories should be preserved for milestones, tasks, approvals, payments, reports, and project health.

## Multi-tenancy and security

The application must be designed as a multi-tenant system from the beginning.

### Tenant isolation

- Every organisation-owned query must be scoped to the current organisation.
- Never trust an organisation ID supplied by the browser without validating membership.
- Use server-side permission checks for every protected mutation and read.
- Avoid exposing sequential identifiers where opaque IDs are more appropriate.
- Add automated tests for cross-organisation access attempts.

### Authentication and authorisation

- Keep authentication and authorisation separate.
- Enforce permissions on the server, not only in UI components.
- Use least-privilege defaults.
- Require explicit access for external stakeholders.
- Record invitation, membership, permission, and access changes.
- Design the permission model so more granular project, phase, unit, document, and financial permissions can be added later.

### AWS S3 security

- Use private buckets.
- Block public access.
- Encrypt objects at rest.
- Use server-generated presigned URLs.
- Validate upload size, MIME type, extension, and ownership.
- Store object metadata in PostgreSQL.
- Do not expose raw bucket credentials to the browser.
- Consider malware scanning and lifecycle policies before production rollout.
- Use separate prefixes or buckets for environments where appropriate.

### Application security

- Validate all external input with schemas.
- Protect against CSRF where applicable.
- Apply rate limits to authentication, invitations, uploads, and public-facing endpoints.
- Avoid logging tokens, passwords, payment details, signed URLs, or sensitive documents.
- Use secure cookies and appropriate security headers.
- Keep secrets in environment or secret-management systems, never in Git.
- Review dependencies regularly.

This product may contain sensitive identity, financial, contractual, property, and project information. Production deployment requires a formal security review before handling real customer data.

## Environment variables

Database credentials are provisioned on Neon and written into the env files by
the Neon CLI (see [docs/deployment/database.md](docs/deployment/database.md)),
not copied by hand.

```bash
# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000
# presentation = safe fictional demo data; live = real organisation data.
NEXT_PUBLIC_APP_MODE=presentation

# Database (written by `neon deploy`; both URLs come from the same branch)
DATABASE_URL=postgresql://USER:PASSWORD@ep-xxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://USER:PASSWORD@ep-xxx.REGION.aws.neon.tech/neondb?sslmode=require

# Authentication. One shared secret: the API signs session JWTs with it and the
# web app encrypts its Auth.js session cookie with the same value.
AUTH_SECRET=replace-with-a-long-random-secret

# AWS
AWS_REGION=eu-west-1
AWS_ACCESS_KEY_ID=replace-me
AWS_SECRET_ACCESS_KEY=replace-me
AWS_S3_BUCKET=replace-me

# Optional observability and email integrations
# SENTRY_DSN=
# EMAIL_FROM=
# EMAIL_PROVIDER_API_KEY=
```

`DATABASE_URL` (pooled) is for the API at runtime; `DATABASE_URL_UNPOOLED`
(direct) is for Prisma Migrate. Only the API reads database credentials — the web
application never receives them. See
[docs/deployment/database.md](docs/deployment/database.md).

Do not commit `.env`, cloud credentials, signed URLs, production database URLs, or real customer data.

## Local development

### Prerequisites

- Node.js LTS.
- pnpm, npm, or the package manager selected by the repository.
- PostgreSQL 15 or later.
- An AWS account or local S3-compatible development service for object-storage testing.
- Git.

### Install

```bash
pnpm install
```

### Configure environment

```bash
neon deploy
```

The Neon CLI applies `neon.ts` and pulls the linked branch's variables into the
files each consumer reads: `packages/db/.env` for the Prisma CLI and
`apps/api/.env.local` for the API runtime.

### Run database migrations

```bash
pnpm prisma migrate dev
pnpm prisma db seed
```

The exact migration commands may change with the selected database workflow. Migration files must be committed and reviewed.

### Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verify the project

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The scripts above should be defined in `package.json` as the project is bootstrapped.

## Initial user journeys

### Organisation administrator

1. Creates an organisation.
2. Invites staff.
3. Creates teams and assigns roles.
4. Creates a project.
5. Adds a project location and project team.
6. Invites selected stakeholders.

### Project manager

1. Opens the project dashboard.
2. Creates phases, milestones, tasks, and dependencies.
3. Assigns work to staff or contractors.
4. Records approvals and project documents.
5. Submits site progress updates.
6. Reviews delays, risks, and upcoming deadlines.
7. Generates a weekly project report.

### Finance or procurement user

1. Opens a project budget.
2. Adds budget lines and committed costs.
3. Records payments and variations.
4. Reviews outstanding amounts.
5. Shares an approved financial summary with authorised users.

### Client or stakeholder

1. Accepts a secure invitation.
2. Opens the assigned project or unit.
3. Views approved progress updates and documents.
4. Reviews their payment ledger where permitted.
5. Submits a question, issue, or snagging item.
6. Tracks the response and resolution.

## Development principles

### One record, many views

Data should be entered once and presented differently to leadership, project teams, finance, sales, and clients.

### Evidence over promises

Progress updates should connect to dates, photos, inspections, approvals, and responsible people.

### Context before chat

Communication should be attached to tasks, documents, reports, decisions, units, and issues wherever possible.

### Mobile at the site, structured at head office

Field users should be able to submit updates quickly. The resulting data should remain structured enough for reporting and analysis.

### Permission by relationship

A user should see only the records required by their role and relationship.

### Expansion without premature complexity

The MVP should establish clean domain boundaries and secure data ownership without implementing every future feature.

## Suggested implementation sequence

### Phase 1: foundation

- Repository bootstrap.
- Next.js and TypeScript configuration.
- Tailwind design system.
- Database connection and Prisma schema.
- Authentication.
- Organisation membership and permissions.
- CI checks.

### Phase 2: organisation and project portfolio

- Organisation settings.
- Staff directory.
- Roles and invitations.
- Project CRUD.
- Project locations.
- Project teams.
- Portfolio dashboard.

### Phase 3: delivery control

- Phases, buildings, units, and assets.
- Tasks and milestones.
- Dependencies and deadlines.
- Site updates.
- Documents and approvals.
- Audit trail.

### Phase 4: reporting and financial checkpoints

- Report templates.
- Report generation.
- Budget and cost records.
- Payment milestones.
- Variations.
- Portfolio summaries.

### Phase 5: focused client portal

- Stakeholder relationships.
- Invitations.
- Permissioned project views.
- Shared documents.
- Payment ledger.
- Questions, issues, inspections, and handover.

## Collaboration with Trae, Kiro, and KiroCrew

This repository is intended to support parallel development by humans and agents.

### Branching

- `main` should remain deployable.
- Work should happen in short-lived feature branches.
- Use one branch per coherent feature or fix.
- Do not have multiple agents modify the same files without coordination.
- Pull before starting work and rebase or merge carefully before opening a pull request.

Suggested branch names:

```text
feature/organisation-memberships
feature/project-dashboard
feature/s3-document-storage
feature/site-updates
fix/project-permission-leak
chore/ci-typecheck
```

### Agent task boundaries

Each KiroCrew agent should receive:

- A single bounded objective.
- The relevant product requirement.
- The files or feature area it owns.
- The expected tests.
- The acceptance criteria.
- Any known dependency on another branch or agent.

Agents should not silently change the database model, authentication model, permission model, or public API without documenting the change and updating tests.

### Pull request expectations

Every pull request should include:

- Problem statement.
- Scope of change.
- Screenshots or recordings for UI changes.
- Database migration notes.
- Security and permission implications.
- Test coverage.
- Manual verification steps.
- Known follow-up work.

Before merging:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

### Shared development rules

- Keep commits focused.
- Avoid drive-by formatting changes.
- Do not commit generated secrets or local data.
- Update the README or documentation when setup or architecture changes.
- Prefer explicit domain code over clever abstractions.
- Treat permission checks as part of the feature, not a later hardening task.

## Testing strategy

### Unit tests

Use unit tests for:

- Permission decisions.
- Status transitions.
- Date and schedule calculations.
- Budget and payment calculations.
- Validation schemas.
- Report data transformations.

### Integration tests

Use integration tests for:

- Organisation membership.
- Project creation and assignment.
- Database queries with tenant isolation.
- Document metadata and S3 object permissions.
- Report generation.
- Client and stakeholder access.

### End-to-end tests

Prioritise these journeys:

- Create organisation and invite a user.
- Create project and assign staff.
- Create milestone and task.
- Upload and share a document.
- Submit a site update.
- Generate a report.
- Invite a client and verify restricted access.
- Confirm one organisation cannot access another organisation’s data.

## Roadmap after the MVP

Potential future modules include:

- Advanced construction planning and earned-value reporting.
- Procurement and supplier management.
- Full client relationship management.
- Sales pipeline and inventory.
- Facility and estate management.
- Maintenance and work orders.
- Resident and estate-association services.
- Lender and investor data rooms.
- Public-private partnership and concession tracking.
- Integrations with accounting, payments, maps, messaging, and identity services.
- Mobile applications.
- Cross-organisation partner collaboration.

Future modules should be added around the same organisation, project, asset, stakeholder, document, and permission model.

## License

Add the project license before the first public release.

## Status

Phases 0 to 5 are implemented, and Phase 6 — hardening and release readiness —
is complete. Phase 0 — repository and delivery foundation — Phase 1 — the
presentation experience — Phase 2 — organisation and project portfolio —
Phase 3 — delivery structure (phases, buildings, units, and assets), the
delivery schedule (milestones and tasks), dependencies and deadlines, site
updates, the document register (documents, versions, and approvals), and the
audit trail — Phase 4 — project budgets, cost entries and the financial summary,
payment milestones and client payments, variations and change orders, report
templates and generated reports, and portfolio financial summaries — Phase 5 —
the stakeholder register and client access, the client portal, the client payment
ledger, questions and issues, inspections and handover, and shared documents.

Phase 6 added no product surface. It delivered the seed and demo dataset, an
authorization review, CI hardening, request-correlated error responses, and the
deployment runbooks under `docs/deployment/`.

Separately, the **client-interaction expansion** (a distinct track, Phases 0–7)
is complete. It extends the internal operating system with a client lifecycle
and portal around it; each phase is documented in `docs/phase-1-client-interaction-report.md`
through `docs/phase-7-client-interaction-report.md`. **Phase 7 — presentation
completion and release verification — is the final phase:** the presentation
build now demonstrates the complete twelve-step fictional client journey from
both the developer's side and the client portal, and the release was verified
with the full quality gate, a security review, and a mobile/desktop visual
review.

The private object store that the document register depends on is now
provisioned and configured through the API's environment (see
`docs/deployment/s3.md`); the S3 decision in
`docs/adr/0004-deferred-decisions.md` is resolved. Until a bucket is configured
for an environment, the register still works and only the routes that sign an
upload or download URL report storage as unavailable.

## Implemented repository structure (Phase 0)

The repository is a pnpm workspace monorepo. Internal packages are consumed as
TypeScript source.

```text
apps/
  web/        Next.js 15 (App Router), React, Tailwind CSS
  api/        Fastify API (owns domain operations, authz, DB, S3, audit)
packages/
  config/     Shared tsconfig presets and Zod environment validation
  domain/     Permission rules and tenant scoping (unit tested)
  db/         Prisma schema, client, migrations, seed
  storage/    Server-only S3 presigned URL service
  ui/         Shared React design-system components
docs/
  adr/        Architecture Decision Records
  deployment/ Vercel, Render, PostgreSQL, and S3 runbooks
.trae/agents/ Bounded agent role definitions
.github/workflows/  CI (lint, format, typecheck, test, build)
```

See `docs/architecture.md` for boundaries and `docs/adr/` for the decisions
behind them.

## Local commands (Phase 0)

```bash
pnpm install        # install all workspaces and generate the Prisma client
neon deploy         # apply neon.ts and pull the branch's env vars
pnpm db:generate    # prisma generate
pnpm db:migrate     # prisma migrate dev (requires the Neon DATABASE_URL_UNPOOLED)
pnpm db:seed        # seed minimal demo data
pnpm dev            # web on :3000, api on :4000
pnpm lint           # eslint
pnpm format:check   # prettier
pnpm typecheck      # tsc across all workspaces
pnpm test           # vitest across all workspaces
pnpm build          # build web and api
pnpm verify         # run the full quality gate
```

Health checks: `GET http://localhost:4000/health` (API liveness),
`GET http://localhost:4000/health/ready` (API readiness, includes database), and
`GET http://localhost:3000/api/health` (web).

## Presentation experience (Phase 1)

The presentation build demonstrates the product with safe fictional demo data.
It runs without a database or any production credentials and shows a visible
demo-data banner. See `docs/adr/0003-presentation-mode-and-demo-data.md`.

Presentation views (all server-rendered, no client-side data fetching):

| Route | View |
| --- | --- |
| `/` | Branded landing page and product explanation |
| `/dashboard` | Organisation dashboard (portfolio health, watchlist, activity) |
| `/projects` | Project portfolio dashboard |
| `/projects/[projectId]` | Project detail (milestones, tasks, team, client access, costs) |
| `/projects/[projectId]/timeline` | Project timeline (baseline vs actual, dependencies, delay register) |
| `/team` | Team and responsibility view |
| `/progress` | Site progress update view (filterable by project) |
| `/reports` | Reports view (filterable by weekly/monthly) |
| `/projects/[projectId]/client-relations` | Internal client-relations view of the 12-step client journey |
| `/portal` | Client portal preview (switchable demo client) |

Demo data lives in `apps/web/src/demo/` and is never mixed with repository
queries. Financial figures are illustrative and are not a replacement for
accounting software.

### The fictional client journey

Presentation mode demonstrates the complete twelve-step client journey from the
specification: a prospect is qualified, a site visit is booked, a unit is
reserved, a document is requested, a deposit is recorded, a construction
milestone is shared, a delay notice is issued with a revised date, a variation is
presented for the client's decision, an inspection is scheduled, snags are
recorded and resolved, handover is completed, and a post-handover defect is
reported and resolved. Each step is shown twice — the **internal developer
view** on `/projects/[projectId]/client-relations` and the **client portal view**
on `/portal` — so the separation between the two is visible. The internal view
includes an internal note (`sharedWithClient: false`) and the "what the client
can never see" summary to make the boundary explicit; the client view never
lists internal notes, organisation-wide financials, unrelated projects, or other
clients.

## Organisation and project portfolio (Phase 2)

With `NEXT_PUBLIC_APP_MODE=live`, the same routes render real organisation data
read from the API and the Neon database. In `presentation` mode they continue to
render demo data, so the two paths never mix.

### Web routes (live mode)

| Route | View |
| --- | --- |
| `/dashboard` | Portfolio dashboard (totals, budget, attention list, recent projects) |
| `/projects` | Project register with search and status filter, plus project creation |
| `/projects/[projectId]` | Project detail: edit, location, team, archive |
| `/projects/[projectId]/structure` | Delivery structure: phases, buildings, units, and assets |
| `/projects/[projectId]/schedule` | Delivery schedule: milestones, tasks, dependencies, and deadlines |
| `/projects/[projectId]/site-updates` | Site updates: progress notes with weather, workforce, and client sharing |
| `/projects/[projectId]/finance` | Finance: budget with category lines, plus committed and actual cost entries |
| `/projects/[projectId]/finance/payments` | Payment plan: scheduled instalments and the payments received against them |
| `/projects/[projectId]/finance/variations` | Variations: change orders and the revised contract value |
| `/projects/[projectId]/reports` | Reports: periodic reports and their approval and sharing |
| `/projects/[projectId]/documents` | Documents: the project document register, versions, approvals, and client sharing |
| `/projects/[projectId]/client-relations` | Client relations: a project's client issues, inspections, and handover checklist |
| `/reports` | Reporting: the portfolio report register and reusable templates |
| `/documents` | Documents: the portfolio document register |
| `/clients` | Client register: stakeholders, their project, and portal access |
| `/portal` | Client portal: the client's own projects and the records shared with them |
| `/team` | Staff directory, roles, and invitations |
| `/activity` | Activity log: the organisation's append-only audit trail, filterable |
| `/settings` | Organisation profile and counts |
| `/invitations/accept` | Public one-time invitation acceptance (no session required) |
| `/sign-in` | Credentials sign-in for the live application |

Each live view resolves the session server-side, asks the API for data, and hides
controls the viewer's role cannot use. Hiding a control is a convenience only —
the API independently enforces the permission and returns the caller's only
visible organisation scope.

### API surface (live mode)

| Area | Endpoints |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Organisation | `GET /organisations/current`, `PATCH /organisations/current` |
| Staff | `GET /members`, `PATCH /members/:membershipId`, `DELETE /members/:membershipId` |
| Invitations | `GET /invitations`, `POST /invitations`, `POST /invitations/accept`, `DELETE /invitations/:invitationId` |
| Projects | `GET /projects`, `POST /projects`, `GET /projects/:projectId`, `PATCH /projects/:projectId`, `DELETE /projects/:projectId` |
| Project team | `GET|POST /projects/:projectId/team`, `DELETE /projects/:projectId/team/:membershipId` |
| Delivery structure | `GET /projects/:projectId/structure`, `POST /projects/:projectId/phases|buildings|units|assets`, `PATCH|DELETE /phases|buildings|units|assets/:id` |
| Delivery schedule | `GET /projects/:projectId/schedule`, `POST /projects/:projectId/milestones|tasks`, `PATCH|DELETE /milestones|tasks/:id`, `POST /tasks/:taskId/dependencies`, `DELETE /tasks/:taskId/dependencies/:dependsOnTaskId` |
| Site updates | `GET|POST /projects/:projectId/site-updates`, `PATCH|DELETE /site-updates/:siteUpdateId`, `POST /site-updates/:siteUpdateId/share` |
| Budgets | `GET|POST /projects/:projectId/budget`, `PATCH|DELETE /budgets/:budgetId`, `POST /budgets/:budgetId/approve`, `POST /budgets/:budgetId/lines`, `PATCH|DELETE /budget-lines/:budgetLineId` |
| Cost entries | `GET|POST /projects/:projectId/cost-entries`, `PATCH|DELETE /cost-entries/:costEntryId` |
| Payment plan | `GET /projects/:projectId/payments`, `POST /projects/:projectId/payment-milestones`, `PATCH|DELETE /payment-milestones/:paymentMilestoneId`, `POST /projects/:projectId/payments`, `PATCH|DELETE /payments/:paymentId` |
| Variations | `GET|POST /projects/:projectId/variations`, `PATCH|DELETE /variations/:variationId`, `POST /variations/:variationId/submit`, `POST /variations/:variationId/approve`, `POST /variations/:variationId/reject` |
| Report templates | `GET|POST /report-templates`, `PATCH|DELETE /report-templates/:templateId` |
| Reports | `GET /reports`, `GET|POST /projects/:projectId/reports`, `PATCH|DELETE /reports/:reportId`, `POST /reports/:reportId/approve`, `POST /reports/:reportId/share` |
| Documents | `GET /documents`, `GET|POST /projects/:projectId/documents`, `PATCH|DELETE /documents/:documentId`, `POST /documents/:documentId/versions`, `GET /documents/:documentId/versions/:versionId/download`, `POST /documents/:documentId/decision`, `POST /documents/:documentId/share` |
| Client register | `GET /stakeholders`, `GET|POST /projects/:projectId/stakeholders`, `PATCH|DELETE /stakeholders/:stakeholderId`, `POST|DELETE /stakeholders/:stakeholderId/access` |
| Client issues | `GET|POST /projects/:projectId/issues`, `PATCH|DELETE /issues/:issueId`, `POST /issues/:issueId/respond` |
| Inspections | `GET|POST /projects/:projectId/inspections`, `PATCH|DELETE /inspections/:inspectionId` |
| Handover | `GET|POST /projects/:projectId/handover`, `PATCH|DELETE /handover-items/:handoverItemId` |
| Client portal | `GET /portal/projects`, `GET /portal/projects/:projectId`, `GET /portal/projects/:projectId/documents/:documentId/versions/:versionId/download` |
| Audit trail | `GET /audit` |
| Portfolio | `GET /portfolio/summary`, `GET /portfolio/financials` |
| Health | `GET /health`, `GET /health/ready` |

Every protected route requires a bearer token and the caller's organisation
(`X-Organisation-Id`), validated against their memberships. See
`docs/adr/0002-multi-tenancy-and-authorization.md` and
`docs/architecture.md`.

### Demo sign-in credentials (seeded)

`pnpm db:seed` creates one fictional organisation — "Demo Development Co." — with
these accounts, all sharing the password `DemoPassw0rd!`:

| Email | Role |
| --- | --- |
| `owner@example.com` | Owner |
| `admin@example.com` | Admin |
| `manager@example.com` | Project manager |
| `member@example.com` | Member |
| `viewer@example.com` | Viewer (read-only) |
| `contractor@example.com` | Contractor |
| `client@example.com` | Client |

With `DEMO_LOGIN=1` set in `apps/web/.env.local`, `/sign-in` also shows a
one-click button for each account above, so the whole application can be
explored without typing credentials. The flag is off unless it is explicitly set,
and the buttons only appear in live mode, so no deployed environment exposes a
password-free entry point.

The seed is idempotent and is fictional demo data, not customer data. It covers
the full surface implemented so far — delivery structure and schedule, site
updates, budgets, cost entries, the payment plan and receipts, variations,
report templates and reports, the Phase 3 document register (documents with
their versions and recorded approvals), and the Phase 5 client records
(stakeholders, issues, inspections, and handover). The `client@example.com`
account is a stakeholder on "Marine Drive Estate" with portal access granted, so
the client portal — including its shared documents — can be explored end to end.

## Delivery structure (Phase 3, slice 1)

Each project carries its own delivery structure: **phases** (delivery stages),
**buildings** (optionally linked to a phase), **units** (within a building), and
**assets** (optionally tied to a building or unit). Every record is scoped to the
owning project's organisation, and the whole tree is controlled by the project
permission: `project:read` to view it, `project:update` to change it.

- Access is proven cross-organisation-safe by tests: another organisation's
  structure returns 404, and a viewer can read but not write.
- Cross-project references (a building pointing at another project's phase, a
  unit at another project's building) are rejected with a 422.
- Domain invariants the schema cannot express — a unit's floor area must be
  positive, an asset's quantity must be at least one — are enforced in
  `packages/domain` and surface as 422 domain-rule violations rather than
  schema errors.
- Removals are soft deletes; archived records stay in the database and drop out
  of the structure view.

## Delivery schedule (Phase 3, slice 2)

Each project carries its own delivery schedule: **milestones** (its dated goals,
optionally weighted as a share of the project and optionally linked to a phase)
and **tasks** (the work that satisfies a milestone, optionally assigned to an
organisation member). Like the structure, both hang off the owning project, so
the project permission governs them: `project:read` to view, `project:update` to
change.

- Access is proven cross-organisation-safe by tests: another organisation's
  schedule returns 404, and a viewer can read but not write.
- Cross-project references are rejected with a 422 — a task pointing at another
  project's milestone, or a milestone or task pointing at another project's
  phase. Assigning a task to someone who is not a member of the organisation is
  rejected with a 422.
- Bounded numeric rules the schema cannot express — a milestone's weight and a
  task's progress must be between 0 and 100 percent, and a task's planned or
  actual end cannot precede its start — are enforced in `packages/domain` and
  surface as 422 domain-rule violations rather than 400 schema errors.
- A patch that omits a field keeps the stored value; an explicit null clears it.
- Removals are soft deletes. Deleting a milestone leaves its tasks in place (the
  milestone reference is set to null) rather than cascading.

## Dependencies and deadlines (Phase 3, slice 3)

Tasks can wait on one another: a **task dependency** is a finish-to-start link
that says a task may not start until the task it depends on is done. A task's
**deadline** is not stored — it is derived on read from the task's own dates and
whether its prerequisites are finished, in one place
(`summariseDeadline` in `packages/domain`) so the API and the web application
always agree.

- A dependency joins two distinct tasks in the **same project**. A self-link, a
  link to another project's task, or a link that would close a circular chain of
  tasks is a domain-rule violation (422); an exact repeat of an existing link is
  a conflict (409).
- Deadline states, in precedence order: **Done** (the task is finished),
  **Overdue** (its planned end has passed), **Blocked** (it waits on unfinished
  work), **Due soon** (within a week of its planned end), **On track**, and
  **Unscheduled** (no planned end and no blockers).
- Cross-organisation access is proven impossible by tests — another
  organisation's task cannot be linked or unlinked (404) — and a viewer can read
  the schedule but not change a dependency (403).
- Dependencies cascade away with their tasks; the whole graph is read, scoped,
  and cleaned through the owning project's organisation in a single query.

## Site updates (Phase 3, slice 4)

A **site update** is a progress note filed from site against a project: what was
done on the day, the weather and the workforce on site, an optional overall
progress figure, and whether the note may be shown to the client.

- A note is scoped to its project, which carries `organisationId`, so another
  organisation's note can never be read or changed even if its id is known. The
  tenancy boundary is proven by tests (404).
- The author is recorded but is never required: the reference is set to null when
  the author leaves, so the note survives them.
- The note's own rules are enforced in the domain layer and surface as 422
  domain-rule violations rather than 400 schema errors: progress is a share of
  the project (0–100), the workforce is a non-negative headcount, and a location
  is all-or-nothing — both coordinates or neither, the same rule a project
  follows.
- Sharing a note with the client is a distinct action with its own audit event
  (`site_update.shared_with_client`), separate from an ordinary edit, so the
  decision to disclose is never folded into a routine change.
- Reading uses `site_update:read` and every write uses `site_update:create`; a
  viewer has neither and is refused (403).
- Photo and media attachments are deferred until the object-store region and
  bucket are settled; the note currently stores only its metadata. See
  `docs/adr/0004-deferred-decisions.md`.

## Audit trail (Phase 3, slice 6)

Every write across the platform — registering an organisation, inviting a
member, creating or changing a project, filing a site update, and so on — records
an **audit event**. Events are append-only: there is no update or delete path.
This slice adds the read surface that turns the trail into an activity log; the
events themselves were already being written.

- The trail is scoped to the organisation that owns the event, so another
  organisation's history can never be read even by guessing an id. The tenancy
  boundary is proven by tests.
- Reading is gated by `audit:read`: owners, administrators and managers hold it,
  and members, viewers, clients and contractors are refused (403).
- An event stores only its actor's user id — there is no relation — so the read
  layer resolves the actor's name with a follow-up lookup. That keeps the history
  readable after the actor's membership is removed, which is exactly when an
  audit trail matters most. An event with no recorded actor renders as the
  system.
- The log is filterable by entity type and by action, and is windowed with a
  limit/offset (`GET /audit?entityType=…&action=…&limit=…&offset=…`); an
  unrecognised filter value matches nothing rather than failing, so a stale link
  never breaks the page.
- Action and entity names live in `packages/domain/src/audit.ts`; the web
  interface renders them through label maps in `apps/web/src/lib/labels.ts`.
- Metadata is for context only and must never contain secrets or signed URLs.
  The activity screen shows it as a compact summary, not as a contract.

## Project budget (Phase 4, slice 1)

Phase 4 adds reporting and financial checkpoints. This first slice records a
project's **budget**: its commercial target broken into category lines. It is not
a replacement for an accounting system — it is project-level commercial
visibility.

- A project has **at most one live budget**. A revision soft-deletes the previous
  budget and creates a new one, so approved figures stay in the audit history
  while the live view always shows a single target. The rule is enforced by a
  partial unique index (`budgets(projectId) WHERE "deletedAt" IS NULL`), not by
  the route alone.
- A budget is a **draft** until it is approved. Only a draft may be changed or
  have lines added or removed; approving it freezes the figures. These are domain
  rules (`packages/domain/src/budget.ts`) and return **422** — distinct from a
  schema failure (**400**).
- A line allocates a positive amount to a cost category. Zero and non-positive
  amounts are rejected; the total is the sum of the live lines, rounded to the
  two decimal places money is stored with, so a floating-point artefact never
  reaches the screen.
- Reads need `finance:read`; every write needs `finance:manage` (owners,
  administrators and managers). A budget is scoped through its owning project's
  organisation, so a budget in another tenant returns **404** even when its id is
  known.
- Every create, change, approval and removal records an audit event
  (`budget.created`, `budget.approved`, `budget_line.added`, …).
- The screen lives at `/projects/[projectId]/finance`; money columns are
  `Decimal(18, 2)` and arrive over JSON as strings, converted at the point of use.

## Project cost entries (Phase 4, slice 2)

The second Phase 4 slice records what a project has actually **committed** and
**spent**, and reads the position against the budget. Like the budget, it is
project-level commercial visibility, not an accounting system.

- A cost entry records a **type** (`COMMITTED` or `ACTUAL`), a cost category, a
  name, a positive amount, an optional reference (a purchase order or invoice
  number) and an optional date. Committed and actual costs are separate,
  **additive** buckets — a commitment is an outstanding obligation, an actual
  cost is settled spend — so together they are the project's total cost
  exposure.
- Entries hang off the project, not the budget, so they describe activity rather
  than the target and are never frozen by a budget's approval. They are scoped
  through the owning project's organisation, so an entry in another tenant
  returns **404** even when its id is known.
- The read endpoint returns the financial position alongside the entries: the
  live budget total (or zero when no budget exists), the committed and actual
  totals, the total cost, and what remains. `remaining` is the budget total less
  the committed and actual costs, and may go negative — that is exactly the
  overspend worth surfacing rather than hiding.
- Amounts must be positive and representable; zero and non-positive amounts are
  rejected as a domain rule (**422**), and the summary is rounded to the two
  decimal places money is stored with. These rules live in
  `packages/domain/src/cost.ts`.
- Reads need `finance:read`; every write needs `finance:manage`. Every create,
  change and removal records an audit event (`cost_entry.created`, …).
- The screen shares `/projects/[projectId]/finance` with the budget: a financial
  position strip (budget, committed, actual, remaining), the budget and its
  lines, then the cost-entry register.

## Project payment plan (Phase 4, slice 3)

The third Phase 4 slice records the **receivables** side: the instalments a
project expects to collect and the payments that have been received against
them. It is the mirror of the cost-entry slice — money coming in rather than
money going out — and, like it, project-level commercial visibility rather than
an accounting system.

- A **payment milestone** is a scheduled instalment: a name, an order in the
  plan, an optional due date, and a positive amount. A **payment** is money
  received: a positive amount, the date it was received (required, defaulting to
  today), a method (bank transfer, card, cash, cheque, or other), an optional
  reference and notes, who recorded it, and an optional link to the instalment it
  settles.
- Both hang off the project, which carries `organisationId`, so a plan item or
  receipt in another tenant returns **404** even when its id is known. The
  tenancy boundary is proven by tests.
- Whether an instalment is settled is **derived, never stored**. The read
  endpoint returns the plan, the receipts, and the position computed in one place
  (`summarisePaymentPlan` in `packages/domain/src/payment.ts`), so the schedule
  and the money can never disagree. An instalment is **Paid** once the receipts
  attributed to it cover its amount, **Part paid** when only some has arrived,
  and **Outstanding** otherwise.
- `received` counts every payment recorded against the project, including a lump
  sum not tied to an instalment, so an unattributed receipt still reduces what is
  outstanding; each instalment's own position counts only the payments attributed
  to it. `outstanding` is scheduled less received and may go negative.
- A payment may only be attributed to an instalment in the **same project**;
  naming one from another project is rejected as a bad cross-reference (**422**).
  Amounts must be positive and representable; zero is rejected as a domain rule
  (**422**). Every figure is rounded to the two decimal places money is stored
  with.
- Removing a milestone does not remove the money received against it — the
  receipts are left in place and simply become unattributed (`onDelete: SetNull`).
- Reads need `finance:read`; every write needs `finance:manage`. Every create,
  change and removal records an audit event (`payment_milestone.created`,
  `payment.recorded`, …).
- The screen lives at `/projects/[projectId]/finance/payments`, linked from the
  finance position screen: a position strip (scheduled, received, outstanding),
  the plan with each instalment's derived state, and the receipts register.

## Project variations (Phase 4, slice 4)

The fourth Phase 4 slice records **change orders**: the additions and omissions
raised against a project after the budget was set, and the movement they make to
the contract value. A variation is the paper trail for a change — what was asked
for, who raised it, what was decided — as well as the figure that moves the
bottom line.

- A **variation** is a project-scoped change: an optional reference, a title, an
  optional description, a type (addition or omission), a positive **magnitude**
  amount, an optional reason, and a status. The type carries the direction;
  the amount is always a positive magnitude, so an omission of 200,000 is held
  as `type: OMISSION, amount: 200000`, never a negative addition.
- Variations hang off the project, which carries `organisationId`, so a change
  in another tenant returns **404** even when its id is known. The tenancy
  boundary is proven by tests.
- A variation moves through a fixed lifecycle: raised as a **Draft**, then
  **Submitted** for a decision, then **Approved** or **Rejected**. The gates are
  enforced on the server (`assertVariationEditable`, `assertVariationSubmittable`,
  `assertVariationDecidable` in `packages/domain/src/variation.ts`): a variation
  is editable **only while a draft**, submittable **only from a draft**, and
  decidable **only once submitted**. A submitted change is frozen — a further
  change is a new variation. A decided change is never edited or reopened.
- Only **approved** variations move the contract. A rejected change is kept for
  the record without changing any figure. The summary is derived, never stored
  (`summariseVariations`): approved additions, approved omissions, their net,
  and the counts by status. The **revised contract value** is the base budget
  plus the net approved change (`revisedBudget`). Every figure is rounded to the
  two decimal places money is stored with.
- Amounts must be positive and representable; zero is rejected as a domain rule
  (**422**). A decided variation records who decided it and when.
- Removing a variation is a soft delete and is allowed **only while it is a
  draft**; a submitted or decided change cannot be removed.
- Reads need `finance:read`; every write needs `finance:manage`. Every create,
  change, submission, decision and removal records an audit event
  (`variation.created`, `variation.submitted`, `variation.approved`, …).
- The screen lives at `/projects/[projectId]/finance/variations`, linked from
  the finance position screen: a position strip (approved additions, approved
  omissions, net approved change, revised contract value), the change register
  with each variation's status and decision, and raise/edit/submit/decide
  controls gated on the lifecycle and the viewer's role.

## Report templates and generated reports (Phase 4, slice 5)

The fifth Phase 4 slice adds **reporting**: reusable templates that describe what
a report should cover, and the generated reports that record what it did cover.
Together they turn the delivery record already in the platform into a periodic,
signed-off account a client can be shown.

- A **report template** belongs to the organisation, not a single project, so it
  is reusable across the whole portfolio. It carries a name, a kind (weekly or
  monthly), an optional description, an ordered list of **sections**, and an
  active flag. Sections describe what a report should cover (progress, issues,
  next steps); the sections are normalised — trimmed, with blank lines dropped —
  and must number between one and twenty (`assertReportTemplateSections`).
- A **report** belongs to a project: a title, a kind, a period label, a summary,
  a list of **highlights**, an optional progress percentage, and an optional
  link to the template it was prepared from. Highlights are normalised and
  bounded (`assertReportHighlights`); a report may carry at most twenty.
- Reports and templates hang off records that carry `organisationId` — a
  template off the organisation, a report off its project — so a report or
  template in another tenant returns **404** even when its id is known. The
  tenancy boundary is proven by tests.
- A report moves through a fixed lifecycle: prepared as a **Draft**, then
  **Approved** internally, then **Shared** with the client. The gates are
  enforced on the server (`assertReportEditable`, `assertReportApprovable`,
  `assertReportShareable` in `packages/domain/src/report.ts`): a report may be
  edited **only while a draft**, approved **only from a draft**, and shared
  **only once approved**. An approved report is frozen — its content is a
  snapshot, not a live view. Withdrawing an issued report is always allowed;
  sharing an unapproved one is not, so a client never sees an unsigned report.
- Reads need `report:read`; preparing, editing, approving and removing need
  `report:generate`; sharing with the client needs `report:share`. Every create,
  change, approval, sharing and removal records an audit event
  (`report.created`, `report.approved`, `report.shared`, `report.unshared`, …),
  as does every template change (`report_template.created`, …).
- The project screen lives at `/projects/[projectId]/reports`, linked from the
  project detail: a position strip (total, drafts, approved, shared), the report
  register with each report's status and sign-off, and prepare/edit/approve/
  share/remove controls gated on the lifecycle and the viewer's role. The
  portfolio screen lives at `/reports`: the cross-project register of reports
  plus the reusable templates, where the templates are managed once for the
  organisation.

## Portfolio financial summaries (Phase 4, slice 6)

The sixth Phase 4 slice rolls the per-project financials up to the portfolio:
one row per project and a column total, so an executive can compare budgets,
commitments, spend, and remaining headroom across every live project at once.

- The arithmetic is composed in `packages/domain/src/portfolio.ts` from the
  summaries already in the domain, so there is a single definition of each
  figure. `summariseProjectPosition` turns a project's quick budget, its cost
  entries, and its variations into a position; `summarisePortfolioFinancials`
  sums the positions into column totals. Every value is rounded to two decimal
  places (`roundMoney`), so the totals equal the sum of the rows.
- A project's **revised contract** is its base budget plus the **net approved**
  variations only (`revisedBudget`): draft, submitted, and rejected variations
  never move it. Committed and actual costs are then measured against the
  revised contract, and **remaining** is what is left (`revisedBudget −
  totalCost`); it goes negative when a project overspends, and the row is
  coloured to say so.
- The data comes from `portfolioFinancialData` in `packages/db`, scoped to the
  caller's organisation. A project's budget is the sum of its approved budget
  lines where one exists, falling back to the project's quick `budgetAmount`
  otherwise. The repository returns raw grouped buckets; the API route composes
  the domain arithmetic, keeping `packages/db` free of `@ems/domain` imports.
- Reads need `finance:read`, so a viewer — who holds `project:read` but not
  `finance:read` — can see the portfolio summary but is refused the financial
  roll-up with a **403**. The endpoint is `GET /portfolio/financials`.
- The live view is the "Portfolio financial summary" table on `/projects`,
  showing each project's revised contract (with a "+X rev" note when approved
  variations moved it), committed, spent, total cost, and remaining, followed by
  a bold portfolio total. Figures are not currency-converted; the organisation's
  currency is shown, and a project that carries its own currency is labelled with
  it.
- The roll-up is proven cross-organisation-safe by tests: another organisation's
  projects contribute nothing to the totals, and the portfolio is empty when the
  organisation has no projects.

## Stakeholder register and client access (Phase 5, slice 1)

Phase 5 turns the platform outward. The first slice introduces the **stakeholder**
— a first-class relationship between a person and the organisation, tied to a
project and, optionally, a unit — and the explicit grant that lets that person
sign in and see a controlled view of their own development.

- A stakeholder carries `organisationId` directly **and** a `projectId`, so it
  serves both the organisation-wide register and per-project scoping through the
  project's organisation. Relationships are typed (`HOMEOWNER`, `OFF_PLAN_BUYER`,
  `INVESTOR`, `CONTRACTOR`, and so on) so the register reads meaningfully without
  free-text.
- Portal access is a **separate, explicit grant**, not a property of the
  relationship. Granting links a user account (`userId`) and stamps
  `accessGrantedAt`; revoking clears both while keeping the relationship. A
  stakeholder with no linked user is simply a record — it can never sign in.
- The register is readable across the organisation (`GET /stakeholders`, with an
  optional `?projectId=`) and per project
  (`GET /projects/:projectId/stakeholders`), both behind `client:read`. Creating,
  editing, removing, and granting or revoking access need `client:manage`. A
  viewer, who holds neither, is refused the register entirely with a **403**.
- A unit named on a stakeholder must belong to the same project; a mismatch is a
  **422** `invalid_reference`, and the referenced project and stakeholder are
  resolved through the caller's organisation, so another tenant's record is a
  **404**.
- Every change is audited (`stakeholder.created`, `stakeholder.updated`,
  `stakeholder.deleted`, `stakeholder.access_granted`,
  `stakeholder.access_revoked`). The live register is the `/clients` page.
- Because an external client must never reach the internal registers, the
  `CLIENT` role now holds **only** `portal:read`. It reaches its own records
  exclusively through the portal, which serves the shared projection.

## Client portal (Phase 5, slice 2)

The second slice is the portal itself: the controlled projection a client sees.
It is deliberately narrow — a client reaches only their own projects and only the
records the organisation has explicitly shared.

- `GET /portal/projects` returns the projects the signed-in user holds a
  **granted, active** relationship with (`userId` matches and `accessGrantedAt`
  is set). `GET /portal/projects/:projectId` returns that relationship plus the
  shared records. Both require `portal:read`, which only the `CLIENT` role holds.
- Within a project, the API returns only **site updates marked
  `sharedWithClient`** and **reports that are both shared and `SHARED`** (approved
  then issued). The projection lives in `packages/domain`
  (`clientVisibleSiteUpdates`, `clientVisibleReports`) so the interface and the
  API agree on exactly what "shared" means; nothing else is fetched, so nothing
  else can leak.
- A project the client is not linked to, a project in another tenant, and a
  relationship whose access has been withdrawn are all indistinguishable — each
  is a **404**. The list endpoint returns an empty array rather than an error.
- The live view is `/portal`; in presentation mode the same route renders the
  fictional demo client. The live navigation is role-aware: a client sees only
  the portal, while staff see the portal alongside the internal sections.

## Client payment ledger (Phase 5, slice 3)

The third slice adds the client's own money view. It reuses the internal payment
plan arithmetic rather than inventing a second one.

- `clientPaymentLedger` (in `packages/domain`) takes a project's payment
  milestones and its recorded receipts and pairs each receipt with the
  instalment it settles, producing a ledger of entries with `amount`,
  `paidAmount`, `outstanding`, and a `PaymentState` of `PAID`, `PART_PAID`, or
  `OUTSTANDING`. It is built on the same `summarisePaymentPlan` the internal
  finance screens use, so a client and a member never disagree about a balance.
- The ledger is part of the portal projection: `GET /portal/projects/:projectId`
  returns `ledger` alongside the shared records, resolved in one scoped fetch.
  A receipt not attributed to an instalment still counts toward the totals but
  belongs to no entry, so the numbers always reconcile.
- The portal renders the ledger with a scheduled/received/outstanding summary
  and per-instalment status. A client never sees internal cost or procurement.

## Questions and issues (Phase 5, slice 4)

The fourth slice lets a client raise something and receive an answer.

- A **client issue** is scoped to a stakeholder relationship. A client sees only
  their own issues through the portal projection; staff see every live issue on
  the project through `GET /projects/:projectId/issues` (`client:read`).
- Staff record an issue on a client's behalf, answer it, change its status
  (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), or remove it
  (`client:manage`). The answer stamps `respondedAt` and the answering user.
- An issue that names a stakeholder outside the project is a **422**
  `invalid_reference`; another tenant's project or issue is a **404**. Every
  change is audited (`client_issue.*`).
- Staff work the register on the project's **Client relations** screen; a client
  reads their own issues on `/portal`.

## Inspections and handover (Phase 5, slice 5)

The fifth slice covers the run-up to possession: what was inspected and what has
to be handed over.

- An **inspection** is tied to a project, optionally to a unit and to the client
  it concerns. A clean completion (`COMPLETED`) cannot leave open snags behind —
  the domain rejects it with a **422** `domain_rule_violation`, so the count and
  the status can never contradict each other.
- A **handover item** is one step of the client's checklist, ordered by
  `sequence`. `summariseHandover` rolls the list up for the portal, counting only
  the steps that still apply (`NOT_APPLICABLE` is excluded from the denominator),
  so a step that does not apply never holds the percentage back.
- Staff list, record, update, and remove both
  (`GET /projects/:projectId/inspections`, `/handover` at `client:read`; writes at
  `client:manage`), each write audited (`inspection.*`, `handover_item.*`). The
  portal projection returns the client's own inspections and their checklist plus
  its roll-up; a client's own records only, and another tenant's is a **404**.


