# Estate Developer–Client Platform — Product Overview

A companion to the presentation. It covers three things: **what the platform
is**, the **problems in the space it fills**, and **how it fills them**. Every
figure and screen referenced here comes from the running application; the
fictional demo data used in the presentation is clearly labelled as such inside
the product.

---

## 1. What the platform is

The Estate Developer–Client Platform is a **multi-tenant development operations
system for estate development organisations and their clients**. It gives a
developer one structured source of truth for the whole development lifecycle —
people, projects, land and units, schedules, documents, money, reporting, and
the client relationship — and it derives the **client's experience** from those
same internal records through secure, permissioned views.

The platform has two halves, and the division between them is the whole point:

- **The internal operating system** — what the developer's team uses. The
  portfolio dashboard, the project register, delivery structure and schedule,
  site updates, the document register, budgets and payments, variations,
  reports, the stakeholder register, the client-relations workspace, and the
  organisation's audit trail.
- **The client portal** — a narrow, controlled projection of the internal
  records. A client signs in and sees only their own development and only what
  the organisation has explicitly shared with them: their buyer journey, actions
  and requests, messages, delay notices, decisions, their payment ledger,
  documents, inspections, snags, handover, defects, service requests, and
  announcements.

The two halves are not two products and not two databases. **One record, many
views**: a record is entered once and presented differently to leadership,
project teams, finance, and the client. The client side grows *around* the
internal operating system; it never replaces or forks it.

### What it deliberately is not

The first release is scoped to operational coordination, so it is **not** a
public property marketplace, a general-purpose social network, a full accounting
system, a quantity-surveying suite, a title-verification or valuation engine, a
universal facility-management suite, or an unrestricted cross-organisation
messaging tool. These are documented as future modules, to be added around the
same organisation, project, asset, stakeholder, document, and permission model.

### Who it is for

**Internal organisation users:** organisation administrators; executives and
portfolio managers; project managers; site and construction staff; finance and
procurement staff; sales and client-service staff; legal, compliance, and
approvals staff; facility and estate-management staff.

**External users:** individual homebuyers; off-plan buyers; property investors;
diaspora buyers; corporate and institutional buyers; custom-build clients;
landowners and development partners; government and public-institution partners;
contractors, consultants, suppliers, and agents. Every external user reaches
only what has been explicitly shared with them through a controlled
relationship or portal invitation.

### The lifecycle it covers

The client-interaction expansion extends the platform across the **full
developer–client relationship**, not just the post-sale period: a prospect is
qualified, a site visit is booked, a unit is reserved and allocated, documents
are requested and a contract is prepared, payments are recorded, construction
milestones are shared, a delay notice is issued with a revised date, a variation
is presented for the client's decision, an inspection is scheduled, snags are
recorded and resolved, handover is completed, post-handover defects are raised
and closed, and the relationship continues into after-sales and estate
operations.

### The foundation

Web is Next.js 15 (App Router) deployed to Vercel; the API is Fastify deployed
to Render; PostgreSQL (managed) is the database, with Prisma for schema and
migrations; documents and site evidence live in a **private** S3 bucket reached
only through short-lived signed URLs. **Organisation** is the tenant boundary:
every tenant-owned record is scoped to an organisation, directly or through a
secure chain, and every protected request re-validates the caller's membership
server-side. Authentication (identity) and authorisation (what a role may do)
are deliberately separate, and authorisation lives entirely in the API.

---

## 2. The problems in the space it fills

Estate development is a long, capital-heavy, multi-party process that most
organisations run across spreadsheets, email, WhatsApp, paper files, shared
drives, and disconnected point tools. That produces a recognisable set of
problems.

**1. There is no single source of truth.** Project status lives partly in a
spreadsheet, partly in a chat thread, partly in a site photo someone took on
their phone. Nobody can answer "where are we, really?" from one place, and the
answer differs depending on who is asked.

**2. Visibility into project status is weak.** Executives and portfolio managers
cannot see, at a glance, which projects are healthy, which are slipping, and
which need attention, because the signals are scattered and late.

**3. Responsibility is unclear.** When a milestone slips or a decision stalls,
it is often not recorded who owned the work, who was waiting on whom, or what
the deadline was — so accountability becomes a conversation rather than a fact.

**4. Client communication is ad hoc and opaque.** Buyers — especially off-plan
and diaspora buyers — chase for updates that arrive by phone call, informal
message, or not at all. Communication is fragmented, inconsistent between
clients, and impossible to audit later.

**5. Reporting is delayed and manual.** Weekly and monthly reports are
assembled by hand from several sources, so they are slow, inconsistent, and
often unsigned — the reader cannot tell whether a figure is final.

**6. Financial visibility is limited.** Budget, commitments, spend, payment
instalments, and change orders live in different places, so the relationship
between what was promised, what was committed, and what has actually been
collected or spent is hard to see — and a client and a member of staff can
disagree about a balance.

**7. The buyer's journey is stressful and opaque.** Reservation, documentation,
inspection, snagging, and handover are handed to the client as a series of
disconnected requests and deadlines, so the buyer is never certain what has been
done, what is outstanding, or when they will get their keys.

**8. Evidence of progress is weak.** "We are making progress" is asserted
without dated, attached, attributable evidence, so trust depends on assurances
rather than on a record.

**9. Two audiences have opposite needs from one set of records.** Staff need
full internal detail; clients need a calm, filtered, current-facing view. Most
tools either expose everything (and leak internal notes, other clients' data, and
organisation-wide finance) or expose too little (and starve the client of the
information they were promised).

**10. Relationships and access are not modelled.** A single person may be a
prospect on one project, an owner on a second, and an investor on a third, with
different rights on each. Tools that attach a single "client status" to a person
cannot represent this, and cannot grant or withdraw access cleanly.

---

## 3. How the platform fills them

Each problem is answered by a specific mechanism, and the mechanism is visible
in the running application.

| Problem | How the platform fills it | Where it shows |
| --- | --- | --- |
| No single source of truth | One organisation-scoped relational core — projects, phases, buildings, units, assets, tasks, milestones, documents, budgets, payments, variations, reports, stakeholders — entered once and presented many ways | The whole internal operating system |
| Weak status visibility | A portfolio dashboard with totals, budget, an attention/watchlist, and recent activity; explicit project status and health indicators | `/dashboard`, `/projects` |
| Unclear responsibility | Project teams and assignments, task ownership, and derived deadlines; delays and their reasons are recorded, not remembered | `/team`, `/projects/[projectId]/schedule` |
| Ad-hoc client communication | A relationship-scoped lifecycle with structured communication that is drafted, approved, and only then shared; delay notices carry original and revised dates as separate records | `/projects/[projectId]/client-relations`, `/portal` |
| Delayed, manual reporting | Reusable report templates and generated reports with an explicit draft → approved → shared sign-off, built from the delivery record already in the system | `/reports`, `/projects/[projectId]/reports` |
| Limited financial visibility | Project budgets and lines, committed and actual costs, a payment plan with receipts, variations that move the contract only when approved, and a portfolio financial roll-up | `/projects/[projectId]/finance`, `/projects/[projectId]/finance/payments`, `/projects/[projectId]/finance/variations` |
| Stressful buyer journey | The twelve-step client journey, surfaced to the client as a sequence of clear states, actions, and deadlines | `/portal` |
| Weak evidence of progress | Site updates tied to dates, workforce, weather, and sharing decisions; documents with versions and recorded approvals; a delay notice that never silently overwrites a previous date | `/projects/[projectId]/site-updates`, `/projects/[projectId]/documents` |
| Two audiences from one record set | A permissioned client projection with explicit share rules, so internal notes, organisation-wide finance, unrelated projects, and other clients can never appear in a client's view | `/portal` vs the internal registers |
| Unmodelled relationships and access | A lifecycle that attaches to the **stakeholder relationship** (organisation, project, and optional unit), never to the person; portal access is a separate, explicitly granted, revocable right | `/clients`, portal access controls |

### 3.1 One record, many views

The core move is that the data is entered **once**, internally, and the client
experience is derived from it. There is no separate client database and no
re-entry. When staff record a site update, share a document, raise a variation,
or approve a report, that same record is what the client sees — filtered to
exactly what was shared. This is what makes an update both authoritative
internally and safe externally.

### 3.2 A journal of the relationship, not a status field on a person

A person may be a prospect on one project and an owner on another, so there is
no global "client status" on a person. The lifecycle attaches to the
**relationship** — the stakeholder record, which already carries the
organisation, the project, and an optional unit — and every stage change appends
a history row with the previous stage, the new stage, the actor, the reason, and
the related project, unit, and contract. The journey is a record of what
happened, not a label someone can overwrite.

### 3.3 Client communication that is drafted, approved, then shared

Communication is not a chat stream that leaks. It follows a path of
**draft → in review → approved → shared** (with revocation for withdrawal), and
only a shared communication with client visibility ever reaches the portal. A
delay is a communication category that carries structured commitment dates — the
original commitment, the revised commitment, a reason, an approver — and links
to the notice it supersedes, so a revised date is a new fact rather than a
silent edit of an old one. Internal notes are held on the same timeline but are
never shown to the client; the internal surface labels them explicitly.

### 3.4 Financials that reconcile for both sides

The client's payment ledger is not a second calculation: it reuses the same
payment-plan arithmetic the internal finance screens use. Whether an instalment
is paid, part-paid, or outstanding is **derived, never stored**, so the schedule
and the money can never disagree, and a client and a member of staff never
disagree about a balance. A variation moves the contract value **only once
approved**; a rejected change is kept for the record without changing any figure.
Every amount is rounded to the precision money is stored with, so a
floating-point artefact never reaches a screen.

### 3.5 Reporting with a signature

Reports are prepared from reusable templates that describe what a report should
cover, then move through a fixed lifecycle: prepared as a **draft**, **approved**
internally, then **shared** with the client. An approved report is a frozen
snapshot, not a live view, and a report can only be shared once approved — so a
client never sees an unsigned report. This replaces the slow, unsigned,
hand-assembled report with a signed periodic account drawn from the same record
the team works from.

### 3.6 A controlled projection, enforced on the server

The client portal is deliberately narrow. A client reaches only their own
projects and only records the organisation has explicitly shared: site updates
marked visible to the client, reports that are both approved and issued,
documents that were shared, and their own ledger, issues, inspections, snags,
handover, and defect records. A project the client is not linked to, a project
in another tenant, and a relationship whose access has been withdrawn are all
indistinguishable — the same not-found response — so the system never confirms
the existence of something the caller may not see. Nothing that was not shared
is fetched, so nothing that was not shared can leak.

### 3.7 Security and trust as a feature

The projection is only credible because the boundary behind it is enforced
server-side:

- **Authorisation lives in the API.** Every protected route names the permission
  it requires and re-checks the caller's membership on every request. Hiding a
  button is a convenience, never a guard.
- **Tenant isolation.** Organisation is the tenant boundary; a requested
  organisation is validated against the caller's memberships and is never
  trusted as a fact. Another tenant's record is a not-found even when its
  identifier is known. Identifiers are opaque.
- **The client role is minimal.** An external client holds only the portal
  capability, so an external user can never reach the internal registers.
- **Private storage.** Documents and evidence live in a private bucket reached
  only through short-lived signed URLs; object metadata is held in the database.
- **Audit trail.** Important create, change, approval, sharing, permission, and
  access events are written to an append-only trail scoped to the organisation,
  so the record of who did what survives even after a membership is removed.

---

## 4. The client journey — the through-line

The expansion's centrepiece is a single twelve-step journey, demonstrated end to
end: **prospect qualified → site visit booked → unit reserved → document
requested → deposit recorded → construction milestone shared → delay notice with
a revised date → variation presented for decision → inspection scheduled → snags
recorded and resolved → handover completed → post-handover defect reported and
resolved.**

Every step is shown twice — once from the **developer's side** and once from the
**client portal** — so the separation between internal detail and the client
view is visible rather than asserted. The developer's side additionally shows
the full communication timeline (including internal-only notes) and an explicit
**"what the client can never see"** summary: internal notes, organisation-wide
financials, unrelated projects, and other clients. The client's side shows only
their own journey and only their own shared records, and — as a security
boundary, not just a filter — never another unit's private asset.

---

## 5. The design principles behind the answers

- **One record, many views.** Data is entered once and presented differently to
  leadership, project teams, finance, sales, and clients.
- **Evidence over promises.** Progress connects to dates, photos, inspections,
  approvals, and named people.
- **Context before chat.** Communication is attached to tasks, documents,
  reports, decisions, units, and issues wherever possible.
- **Mobile at the site, structured at head office.** Field users submit updates
  quickly; the resulting data stays structured enough for reporting.
- **Permission by relationship.** A user sees only the records their role and
  relationship require — which is what makes a calm, safe client view possible.
- **Expansion without premature complexity.** Clean domain boundaries and secure
  data ownership first; future modules are added around the same core rather
  than forcing a rewrite.

---

## 6. Status and scope today

The platform is implemented across the foundation, the internal operating
system, the focused client portal, and the client-interaction expansion. The
internal workflows and the client portal are live against the API and the
database; the presentation build demonstrates the complete journey on safe
fictional data.

Known limitations, stated plainly so the presentation does not overstate:

- **Web and end-to-end automated tests are not yet implemented** (the API and
  domain suites are comprehensive and green; the web layer has no test runner
  configured). This is the one outstanding verification item.
- **Service-charge statements are a read model only** — no charge computation,
  interest, or reconciliation.
- **No external notification delivery** — notifications and their read state are
  recorded; email, SMS, and push are deferred.
- **The presentation journey is static demo data** — the client-side controls a
  live client would use (raise a request, acknowledge a document, respond to a
  decision) exist behind the API but are described, not interactive, in
  presentation mode.
- **Deployment prerequisites** — a private S3 bucket, the managed database, and
  matching secrets between web and API are required before handling real
  customer data. **No real customer data is present anywhere in the repository
  or the demo dataset.**

These are documented in the phase reports under `docs/` and in
`docs/architecture.md`.
