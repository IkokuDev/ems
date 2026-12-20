import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  cn,
} from "@ems/ui";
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
  ManagementTransfers,
  ReservationCard,
  ServiceCharges,
  ServiceRequests,
  Snagging,
} from "@/components/client-journey";
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import {
  HandoverStatusPill,
  InspectionStatusPill,
  PaymentStatusPill,
} from "@/components/status-pill";
import {
  DEMO_CLIENT_ID,
  demoClients,
  getClientActions,
  getClientCommunicationsAll,
  getClientDecisions,
  getClientDefects,
  getClientDelayNotices,
  getClientDocumentChecklist,
  getClientHandover,
  getClientInspections,
  getClientLedger,
  getClientReservations,
  getClientServiceCharges,
  getClientServiceRequests,
  getClientSnags,
  getClientVariations,
  getEstateAnnouncements,
  getEstateAssets,
  getJourney,
  getManagementTransfers,
  getProject,
  getUnit,
} from "@/demo";
import { formatCurrency, formatCurrencyFull, formatDate } from "@/lib/format";

/**
 * The internal client-relations view, in presentation mode.
 *
 * This is the staff side of the same records the portal presents to a client.
 * It shows both the internal developer view and the client portal view of each
 * journey step, and it lists internal notes and organisation-wide records that
 * the client never sees. Everything here is fictional demo data.
 */
export function DemoClientRelations({ projectId }: { projectId: string }) {
  const project = getProject(projectId);
  if (!project) notFound();

  const projectClients = demoClients.filter((client) => client.projectId === projectId);
  const client =
    projectClients.find((candidate) => candidate.id === DEMO_CLIENT_ID) ?? projectClients[0];
  if (!client) notFound();

  const unit = getUnit(client.unitId);
  const journey = getJourney();
  const actions = getClientActions(client.id);
  const communications = getClientCommunicationsAll(client.id);
  const reservations = getClientReservations(client.id);
  const checklist = getClientDocumentChecklist(client.id);
  const ledger = getClientLedger(client.id);
  const delayNotices = getClientDelayNotices(client.id);
  const decisions = getClientDecisions(client.id);
  const variations = getClientVariations(client.id);
  const inspections = getClientInspections(client.id);
  const snags = getClientSnags(client.id);
  const handover = getClientHandover(client.id);
  const defects = getClientDefects(client.id);
  const serviceRequests = getClientServiceRequests(client.id);
  const serviceCharges = getClientServiceCharges(client.id);
  const announcements = getEstateAnnouncements(client.projectId);
  const estateAssets = getEstateAssets(client.projectId);
  const transfers = getManagementTransfers(client.projectId);

  const internalNotes = communications.filter((message) => !message.sharedWithClient);
  const nextPayment = ledger.find((entry) => entry.status !== "paid");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Internal client relations · presentation"
        title="The developer's operations view"
        description="The staff side of the same records the client reads in the portal. Each journey step is shown twice — the internal view and the client view — so the separation is obvious."
      />

      <DemoBanner message="This is the internal developer view of a fictional project. Every client, unit, message, and figure below is safe demo data." />

      <Card className="flex flex-col gap-3 border-brand-200 bg-brand-50/40">
        <p className="text-sm text-slate-700">
          <strong className="font-semibold text-slate-900">One record, two views:</strong> internal
          staff work against the full record — internal notes, cost, variations, and every client on
          the project. The client portal is a narrower, permissioned view of the same records. The
          presentation build shows both so the difference is visible.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Staff are viewing
          </span>
          {projectClients.map((candidate) => (
            <span
              key={candidate.id}
              className={cn(
                "rounded-full px-3 py-1 text-sm font-medium",
                candidate.id === client.id
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-500 ring-1 ring-inset ring-slate-300",
              )}
            >
              {candidate.name}
            </span>
          ))}
          <Link
            href={`/portal?client=${client.id}`}
            className="ml-auto text-sm font-medium text-brand-700 underline"
          >
            See the client&apos;s portal view →
          </Link>
        </div>
        {projectClients.length > 1 ? (
          <p className="text-xs text-slate-500">
            {projectClients.length} clients belong to this project; a client can only ever see their
            own records, never another client&apos;s.
          </p>
        ) : null}
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Client"
          value={client.name}
          hint={`${client.relationship} · ${unit ? `${unit.building} ${unit.number}` : "no unit"}`}
        />
        <StatCard
          label="Internal notes on record"
          value={String(internalNotes.length)}
          hint="Never shared with the client"
        />
        <StatCard
          label="Open service requests"
          value={String(serviceRequests.filter((request) => request.status !== "closed").length)}
          hint={`${serviceRequests.length} recorded in total`}
        />
        <StatCard
          label="Next payment"
          value={nextPayment ? formatCurrency(nextPayment.amount - nextPayment.paidAmount) : "—"}
          hint={nextPayment ? `${formatDate(nextPayment.dueDate)}` : "Fully paid"}
        />
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">The twelve-step journey</h2>
          <p className="mt-1 text-sm text-slate-600">
            Each step shows what staff work with internally next to what the client sees in the
            portal.
          </p>
        </div>
        <JourneyOverview steps={journey} showInternal />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Communication timeline</h2>
          <CommunicationTimeline communications={communications} />
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Internal notes are highlighted. They are visible to staff here and are never sent to the
            client portal.
          </p>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Action centre</h2>
          <ActionCentre actions={actions} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Reservation</h2>
          <ReservationCard reservations={reservations} unit={unit} />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Payment ledger</h2>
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
                  <TableCell className="text-sm font-medium text-slate-800">
                    {entry.label}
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
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Document checklist</h2>
          <DocumentChecklist items={checklist} />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Delay notices</h2>
          <DelayNotices notices={delayNotices} />
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Decisions and variations</h2>
        <Card className="flex flex-col gap-3">
          <Decisions decisions={decisions} variations={variations} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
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

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Snags</h2>
          <Snagging snags={snags} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Handover checklist</h2>
          <div className="flex flex-col gap-3">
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
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Defect reports</h2>
          <Defects defects={defects} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Service requests</h2>
          <ServiceRequests requests={serviceRequests} />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Service charges</h2>
          <ServiceCharges charges={serviceCharges} />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Estate announcements</h2>
          <EstateAnnouncements announcements={announcements} />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Estate assets</h2>
          <EstateAssets assets={estateAssets} />
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">Management transfer</h2>
        <Card className="flex flex-col gap-3">
          <ManagementTransfers transfers={transfers} />
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900">What the client can never see</h2>
        <Card className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2 text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <Badge tone="danger">Internal</Badge>
              <span>
                Internal notes such as supplier pricing and negotiation positions (
                {internalNotes.length} on this client&apos;s record alone).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Badge tone="danger">Internal</Badge>
              <span>Organisation-wide financials, budgets, and cost-to-complete figures.</span>
            </li>
            <li className="flex items-start gap-2">
              <Badge tone="danger">Internal</Badge>
              <span>
                Unrelated projects — a client only ever sees the development they belong to.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Badge tone="danger">Internal</Badge>
              <span>
                Other clients. {project.name} has {projectClients.length} clients; none can see
                another&apos;s records.
              </span>
            </li>
          </ul>
        </Card>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/portal?client=${client.id}`}
          className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Open this client&apos;s portal view
        </Link>
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
        >
          Back to the project
        </Link>
      </div>
    </div>
  );
}
