/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  ProgressBar,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  cn,
} from "@ems/ui";
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import {
  ActionCentre,
  CommunicationTimeline,
  Decisions,
  Defects,
  DelayNotices,
  DocumentChecklist,
  EstateAnnouncements,
  EstateAssets,
  JourneyOverview,
  ReservationCard,
  ServiceCharges,
  ServiceRequests,
  Snagging,
} from "@/components/client-journey";
import { webEnv } from "@/lib/env";
import {
  DocumentStatusPill,
  HandoverStatusPill,
  InspectionStatusPill,
  IssueStatusPill,
  PaymentStatusPill,
  UnitStatusPill,
} from "@/components/status-pill";
import {
  DEMO_CLIENT_ID,
  demoClients,
  getClient,
  getClientActions,
  getClientCommunications,
  getClientDecisions,
  getClientDefects,
  getClientDelayNotices,
  getClientDocumentChecklist,
  getClientDocuments,
  getClientHandover,
  getClientInspections,
  getClientIssues,
  getClientLedger,
  getClientReservations,
  getClientServiceCharges,
  getClientServiceRequests,
  getClientSnags,
  getClientVariations,
  getClientVisibleUpdates,
  getEstateAnnouncements,
  getJourney,
  getProject,
  getSharedEstateAssets,
  getUnit,
  teamMemberName,
} from "@/demo";
import { formatCurrency, formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import { LivePortal } from "./live-portal";

export const metadata = {
  title: "Client portal — Estate Developer–Client Platform",
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/**
 * The client portal.
 *
 * The presentation build renders a fictional client's view. The live build
 * resolves the caller's own stakeholder relationships and shows only the
 * records the organisation has explicitly shared with them.
 */
export default async function PortalPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string | string[]; project?: string | string[] }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    return <DemoPortalPage searchParams={searchParams} />;
  }

  const params = await searchParams;
  return <LivePortal projectId={firstParam(params.project)} />;
}

async function DemoPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string | string[] }>;
}) {
  const params = await searchParams;
  const requestedId = firstParam(params.client);
  const client = getClient(requestedId ?? DEMO_CLIENT_ID) ?? getClient(DEMO_CLIENT_ID);
  if (!client) notFound();

  const project = getProject(client.projectId);
  const unit = getUnit(client.unitId);
  const ledger = getClientLedger(client.id);
  const documents = getClientDocuments(client.id);
  const updates = getClientVisibleUpdates(client.id);
  const issues = getClientIssues(client.id);
  const inspections = getClientInspections(client.id);
  const handover = getClientHandover(client.id);

  const journey = getJourney();
  const actions = getClientActions(client.id);
  const communications = getClientCommunications(client.id);
  const reservations = getClientReservations(client.id);
  const checklist = getClientDocumentChecklist(client.id);
  const delayNotices = getClientDelayNotices(client.id);
  const decisions = getClientDecisions(client.id);
  const variations = getClientVariations(client.id);
  const snags = getClientSnags(client.id);
  const defects = getClientDefects(client.id);
  const serviceRequests = getClientServiceRequests(client.id);
  const announcements = getEstateAnnouncements(client.projectId);
  const serviceCharges = getClientServiceCharges(client.id);
  const estateAssets = getSharedEstateAssets(client.projectId);

  const contractValue = unit?.price ?? 0;
  const paidToDate = ledger.reduce((sum, entry) => sum + entry.paidAmount, 0);
  const outstanding = ledger.reduce((sum, entry) => sum + (entry.amount - entry.paidAmount), 0);
  const nextPayment = ledger.find((entry) => entry.status !== "paid");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Client portal preview"
        title="The client's controlled view"
        description="This is exactly what an invited client or stakeholder sees. Every record here is an organisation record that has been explicitly shared — nothing else is visible."
      />

      <DemoBanner message="This preview uses a fictional client, unit, ledger, and documents. No real customer data is present." />

      <Card className="flex flex-col gap-4 border-brand-200 bg-brand-50/40">
        <p className="text-sm text-slate-700">
          <strong className="font-semibold text-slate-900">Why this matters:</strong> the client
          portal is not a marketplace. Clients see approved progress updates, documents shared with
          them, their payment ledger, their own questions and inspections, and their handover
          checklist. They never see internal cost, procurement, or other clients&apos; records.
        </p>
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Preview as client
          </p>
          <div className="flex flex-wrap gap-2">
            {demoClients.map((candidate) => (
              <Link
                key={candidate.id}
                href={`/portal?client=${candidate.id}`}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  candidate.id === client.id
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
                )}
              >
                {candidate.name}
              </Link>
            ))}
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{client.name}</h2>
            <p className="mt-1 text-sm text-slate-600">{client.relationship}</p>
            <p className="mt-1 text-xs text-slate-500">
              {project ? (
                <>
                  {project.name} · {project.location.city}, {project.location.region} ·{" "}
                </>
              ) : null}
              access granted {formatDate(client.accessGrantedOn)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone={client.invitationStatus === "active" ? "success" : "warning"}>
              {client.invitationStatus === "active" ? "Portal active" : "Invitation pending"}
            </Badge>
            {unit ? <UnitStatusPill status={unit.status} /> : null}
          </div>
        </div>

        {unit ? (
          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Unit</p>
              <p className="text-sm font-semibold text-slate-900">
                {unit.building} · {unit.number}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Type</p>
              <p className="text-sm font-semibold text-slate-900">{unit.unitType}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Size</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatNumber(unit.sizeSqm)} m²
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Contract value</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatCurrencyFull(contractValue)}
              </p>
            </div>
          </div>
        ) : null}

        {project ? (
          <ProgressBar value={project.progressPercent} label="Construction progress" tone="brand" />
        ) : null}
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Paid to date"
          value={formatCurrency(paidToDate)}
          hint="Recorded receipts"
        />
        <StatCard
          label="Outstanding balance"
          value={formatCurrency(outstanding)}
          hint="Remaining instalments"
        />
        <StatCard
          label="Next payment"
          value={nextPayment ? formatCurrency(nextPayment.amount - nextPayment.paidAmount) : "—"}
          hint={
            nextPayment ? `${nextPayment.label} · ${formatDate(nextPayment.dueDate)}` : "Fully paid"
          }
        />
        <StatCard
          label="Open items"
          value={issues.filter((issue) => issue.status !== "resolved").length}
          hint={`${inspections.length} inspections scheduled`}
        />
      </section>

      <section id="journey" className="flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Your buyer journey</h2>
          <p className="mt-1 text-sm text-slate-600">
            The twelve steps of the journey, shown exactly as this client sees them. The internal
            developer view is not visible here — it is shown on the staff side of the demo.
          </p>
        </div>
        <JourneyOverview steps={journey} showInternal={false} />
      </section>

      <section id="actions" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Action centre</h2>
        <Card className="flex flex-col gap-3">
          <ActionCentre actions={actions} />
        </Card>
      </section>

      <section id="reservation" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Your reservation</h2>
        <Card className="flex flex-col gap-3">
          <ReservationCard reservations={reservations} unit={unit} />
        </Card>
      </section>

      <section id="communications" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Messages from the team</h2>
        <Card className="flex flex-col gap-3">
          <CommunicationTimeline communications={communications} />
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Internal notes are never listed here. Only messages the organisation has shared with
            this client appear on this timeline.
          </p>
        </Card>
      </section>

      <section id="delay" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Delay notices</h2>
        <Card className="flex flex-col gap-3">
          <DelayNotices notices={delayNotices} />
        </Card>
      </section>

      <section id="decisions" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Decisions and variations</h2>
        <Card className="flex flex-col gap-3">
          <Decisions decisions={decisions} variations={variations} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card id="payments" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Payment ledger</h2>
            <span className="text-xs text-slate-500">
              {formatCurrencyFull(paidToDate)} of {formatCurrencyFull(contractValue)}
            </span>
          </div>
          <ProgressBar
            value={contractValue > 0 ? (paidToDate / contractValue) * 100 : 0}
            tone="success"
          />
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Instalment</TableHeaderCell>
                <TableHeaderCell>Due</TableHeaderCell>
                <TableHeaderCell>Amount</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ledger.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <p className="text-sm font-medium text-slate-800">{entry.label}</p>
                    <p className="text-xs text-slate-400">{entry.reference}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {formatDate(entry.dueDate)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {formatCurrencyFull(entry.amount)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusPill status={entry.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card id="documents" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Shared documents</h2>
            <span className="text-xs text-slate-500">{documents.length} shared</span>
          </div>
          <ul className="flex flex-col gap-3">
            {documents.map((document) => (
              <li
                key={document.id}
                className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">{document.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {document.category} · {document.version} · {document.sizeLabel} · uploaded{" "}
                    {formatDate(document.uploadedOn)}
                  </p>
                </div>
                <DocumentStatusPill status={document.status} />
              </li>
            ))}
          </ul>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Documents that have not been shared with this client are not listed and cannot be opened
            through the portal.
          </p>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Approved progress updates</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {updates.map((update) => (
            <Card key={update.id} className="flex flex-col gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{update.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatDate(update.date)} · {update.progressPercent}% complete
                </p>
              </div>
              <p className="text-sm text-slate-600">{update.summary}</p>
              {update.photos.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {update.photos.map((photo) => (
                    <figure
                      key={photo.id}
                      className="overflow-hidden rounded-lg border border-slate-200"
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        loading="lazy"
                        className="h-32 w-full object-cover"
                      />
                    </figure>
                  ))}
                </div>
              ) : null}
              <p className="text-xs text-slate-400">Shared by {teamMemberName(update.authorId)}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Questions and issues</h2>
          <ul className="flex flex-col gap-3">
            {issues.map((issue) => (
              <li key={issue.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">{issue.title}</p>
                  <IssueStatusPill status={issue.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {issue.category} · raised {formatDate(issue.raisedOn)}
                </p>
                {issue.response ? (
                  <p className="mt-1 text-xs text-slate-600">Response: {issue.response}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>

        <Card id="inspections" className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Inspections</h2>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Inspection</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {inspections.map((inspection) => (
                <TableRow key={inspection.id}>
                  <TableCell>
                    <p className="text-sm font-medium text-slate-800">
                      {inspection.inspectionType}
                    </p>
                    <p className="text-xs text-slate-500">{inspection.inspectorName}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {formatDate(inspection.scheduledFor)}
                  </TableCell>
                  <TableCell>
                    <InspectionStatusPill status={inspection.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Document checklist</h2>
        <Card className="flex flex-col gap-3">
          <DocumentChecklist items={checklist} />
        </Card>
      </section>

      <section id="snags" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Snags</h2>
        <Card className="flex flex-col gap-3">
          <Snagging snags={snags} />
        </Card>
      </section>

      <section id="handover" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Handover checklist</h2>
        <Card className="flex flex-col gap-3">
          {handover.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">{item.label}</p>
                <p className="text-xs text-slate-500">Owner: {item.owner}</p>
              </div>
              <HandoverStatusPill status={item.status} />
            </div>
          ))}
        </Card>
      </section>

      <section id="defects" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Defect reports</h2>
        <Card className="flex flex-col gap-3">
          <Defects defects={defects} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Service requests</h2>
          <ServiceRequests requests={serviceRequests} />
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            A request can target the client&apos;s own unit or a shared estate facility such as the
            inner road or the communal generator.
          </p>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Service charges</h2>
          <ServiceCharges charges={serviceCharges} />
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Estate announcements</h2>
        <Card className="flex flex-col gap-3">
          <EstateAnnouncements announcements={announcements} />
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Shared estate assets</h2>
        <Card className="flex flex-col gap-3">
          <EstateAssets assets={estateAssets} />
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Shared facilities are distinguished from the client&apos;s own private household asset.
          </p>
        </Card>
      </section>
    </div>
  );
}
