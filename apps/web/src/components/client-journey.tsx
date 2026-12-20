import {
  Badge,
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  cn,
} from "@ems/ui";
import {
  AnnouncementStatusPill,
  ClientActionStatusPill,
  DecisionStatusPill,
  DefectStatusPill,
  DocumentChecklistStatusPill,
  EstateAssetStatusPill,
  ManagementTransferStatusPill,
  ReservationStatusPill,
  ServiceChargeStatusPill,
  ServiceRequestStatusPill,
  SnagStatusPill,
} from "@/components/status-pill";
import type {
  ClientAction,
  ClientCommunication,
  ClientDecision,
  DelayNotice,
  DefectReport,
  DocumentChecklistItem,
  EstateAnnouncementView,
  EstateAssetView,
  JourneyStep,
  ManagementTransferView,
  Reservation,
  ServiceChargeView,
  ServiceRequestView,
  Snag,
  Unit,
  Variation,
} from "@/demo";
import { formatCurrencyFull, formatDate, daysBetween } from "@/lib/format";

/**
 * Presentational sections of the client journey, shared by the client portal
 * preview and the internal client-relations presentation view. The components
 * only render the records they are handed, so whose records are visible is
 * decided by the selectors that supply the data, never by the component.
 */

function SectionNote({ children }: { children: string }) {
  return <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">{children}</p>;
}

/** The twelve-step journey, with the internal and client sides shown together. */
export function JourneyOverview({
  steps,
  showInternal,
}: {
  steps: JourneyStep[];
  showInternal: boolean;
}) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step) => (
        <li key={step.number}>
          <Card className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white"
              >
                {step.number}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                <p className="mt-0.5 text-sm text-slate-600">{step.description}</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {showInternal ? (
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Internal staff view
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{step.internalView}</p>
                </div>
              ) : null}
              <div className="rounded-lg border border-brand-200 bg-brand-50/50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                  Client portal view
                </p>
                <p className="mt-1 text-sm text-slate-700">{step.clientView}</p>
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  );
}

/** The client action centre. */
export function ActionCentre({ actions }: { actions: ClientAction[] }) {
  if (actions.length === 0) {
    return <SectionNote>No actions are waiting on this client.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {actions.map((action) => (
        <li
          key={action.id}
          className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-800">{action.title}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {action.actionType} · due {formatDate(action.dueDate)}
            </p>
            <p className="mt-1 text-xs text-slate-600">{action.guidance}</p>
          </div>
          <ClientActionStatusPill status={action.status} />
        </li>
      ))}
    </ul>
  );
}

/**
 * The communication timeline. When the data includes an internal note
 * (`sharedWithClient: false`) it is marked as internal-only — the client view
 * never receives those records in the first place.
 */
export function CommunicationTimeline({
  communications,
}: {
  communications: ClientCommunication[];
}) {
  if (communications.length === 0) {
    return <SectionNote>No messages have been recorded for this client.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {communications.map((communication) => (
        <li
          key={communication.id}
          className={cn(
            "border-b border-slate-100 pb-3 last:border-0 last:pb-0",
            !communication.sharedWithClient && "rounded-lg bg-amber-50 px-3 pt-3",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-slate-800">{communication.subject}</p>
            <Badge tone="neutral">{communication.channel}</Badge>
            <Badge tone="info">{communication.category}</Badge>
            {communication.sharedWithClient ? null : (
              <Badge tone="warning">Internal only — never shown to the client</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">{communication.body}</p>
          <p className="mt-1 text-xs text-slate-400">
            {formatDate(communication.sentOn)} · {communication.sentBy}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The client's unit reservation. */
export function ReservationCard({
  reservations,
  unit,
}: {
  reservations: Reservation[];
  unit?: Unit;
}) {
  if (reservations.length === 0) {
    return <SectionNote>This client has no reservation on record.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {reservations.map((reservation) => (
        <li
          key={reservation.id}
          className="flex flex-col gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-800">
                {unit ? `${unit.building} · ${unit.number}` : reservation.unitId}
              </p>
              <p className="text-xs text-slate-500">
                {reservation.reference} · reserved {formatDate(reservation.reservedOn)}
              </p>
            </div>
            <ReservationStatusPill status={reservation.status} />
          </div>
          <dl className="grid gap-2 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">Deposit recorded</dt>
              <dd className="text-sm font-semibold text-slate-900">
                {formatCurrencyFull(reservation.depositAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Reservation expires</dt>
              <dd className="text-sm font-semibold text-slate-900">
                {formatDate(reservation.expiryDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Sales agreement</dt>
              <dd className="text-sm font-semibold text-slate-900">{reservation.salesAgreement}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

/** The required-document checklist. */
export function DocumentChecklist({ items }: { items: DocumentChecklistItem[] }) {
  if (items.length === 0) {
    return <SectionNote>No documents have been requested from this client.</SectionNote>;
  }
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Document</TableHeaderCell>
          <TableHeaderCell>Requested</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>
              <p className="text-sm font-medium text-slate-800">{item.title}</p>
              <p className="text-xs text-slate-400">{item.required ? "Required" : "Optional"}</p>
            </TableCell>
            <TableCell className="whitespace-nowrap text-sm">
              {formatDate(item.requestedOn)}
            </TableCell>
            <TableCell>
              <DocumentChecklistStatusPill status={item.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Delay notices issued to the client, showing the original and revised dates. */
export function DelayNotices({ notices }: { notices: DelayNotice[] }) {
  if (notices.length === 0) {
    return <SectionNote>No delay notices have been issued to this client.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {notices.map((notice) => (
        <li
          key={notice.id}
          className="flex flex-col gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800">{notice.title}</p>
            <Badge tone="warning">Delay notice</Badge>
          </div>
          <p className="text-sm text-slate-600">{notice.reason}</p>
          <p className="text-xs text-slate-500">
            Original {formatDate(notice.originalDate)} → revised {formatDate(notice.revisedDate)} (
            {daysBetween(notice.originalDate, notice.revisedDate)} days) · issued{" "}
            {formatDate(notice.issuedOn)}
          </p>
          <p className="text-xs text-slate-600">{notice.note}</p>
        </li>
      ))}
    </ul>
  );
}

/** Decisions presented to the client, with each option's cost and time impact. */
export function Decisions({
  decisions,
  variations,
}: {
  decisions: ClientDecision[];
  variations?: Variation[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {decisions.length === 0 ? (
        <SectionNote>No decisions are awaiting this client.</SectionNote>
      ) : (
        <ul className="flex flex-col gap-4">
          {decisions.map((decision) => (
            <li key={decision.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-800">{decision.title}</p>
                  <p className="text-xs text-slate-500">
                    {decision.decisionType} · presented {formatDate(decision.presentedOn)}
                    {decision.decidedOn ? ` · decided ${formatDate(decision.decidedOn)}` : ""}
                  </p>
                </div>
                <DecisionStatusPill status={decision.status} />
              </div>
              <ul className="flex flex-col gap-1">
                {decision.options.map((option) => (
                  <li
                    key={option.label}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm",
                      option.label === decision.chosenOption
                        ? "bg-brand-50 text-brand-900 ring-1 ring-inset ring-brand-200"
                        : "bg-slate-50 text-slate-700",
                    )}
                  >
                    <span className="font-medium">{option.label}</span>
                    <span className="text-xs">
                      {option.costImpact === 0
                        ? "No cost impact"
                        : `+${formatCurrencyFull(option.costImpact)}`}
                      {" · "}
                      {option.timeImpactDays === 0
                        ? "no time impact"
                        : `+${option.timeImpactDays} days`}
                    </span>
                  </li>
                ))}
              </ul>
              {decision.response ? (
                <p className="text-xs text-slate-600">Client response: {decision.response}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {variations && variations.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Variations
          </p>
          <ul className="flex flex-col gap-2">
            {variations.map((variation) => (
              <li
                key={variation.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {variation.title}{" "}
                    <span className="text-xs text-slate-400">{variation.reference}</span>
                  </p>
                  <p className="text-xs text-slate-500">{variation.description}</p>
                </div>
                <span className="text-xs text-slate-600">
                  {variation.costImpact === 0
                    ? "No cost impact"
                    : `+${formatCurrencyFull(variation.costImpact)}`}
                  {" · "}
                  {variation.timeImpactDays === 0
                    ? "no time impact"
                    : `+${variation.timeImpactDays} days`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** Snags raised at inspections. */
export function Snagging({ snags }: { snags: Snag[] }) {
  if (snags.length === 0) {
    return <SectionNote>No snags have been recorded for this client.</SectionNote>;
  }
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>#</TableHeaderCell>
          <TableHeaderCell>Snag</TableHeaderCell>
          <TableHeaderCell>Raised by</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {snags.map((snag) => (
          <TableRow key={snag.id}>
            <TableCell className="text-sm text-slate-500">{snag.sequence}</TableCell>
            <TableCell>
              <p className="text-sm font-medium text-slate-800">{snag.title}</p>
              <p className="text-xs text-slate-500">
                {snag.inspectionType} · {snag.location}
              </p>
            </TableCell>
            <TableCell className="text-sm text-slate-600">
              {snag.raisedByClient ? "Client" : "Site team"}
            </TableCell>
            <TableCell>
              <SnagStatusPill status={snag.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Post-handover defect reports. */
export function Defects({ defects }: { defects: DefectReport[] }) {
  if (defects.length === 0) {
    return <SectionNote>No defects have been reported by this client.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {defects.map((defect) => (
        <li
          key={defect.id}
          className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800">
              {defect.title} <span className="text-xs text-slate-400">{defect.reference}</span>
            </p>
            <DefectStatusPill status={defect.status} />
          </div>
          <p className="text-xs text-slate-500">
            {defect.category} · severity {defect.severity} · raised {formatDate(defect.raisedOn)}
            {defect.resolvedOn ? ` · resolved ${formatDate(defect.resolvedOn)}` : ""}
          </p>
          {defect.response ? (
            <p className="text-xs text-slate-600">Response: {defect.response}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Service requests, each against the client's own unit or a shared facility. */
export function ServiceRequests({ requests }: { requests: ServiceRequestView[] }) {
  if (requests.length === 0) {
    return <SectionNote>This client has raised no service requests.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {requests.map((request) => (
        <li
          key={request.id}
          className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800">{request.title}</p>
            <ServiceRequestStatusPill status={request.status} />
          </div>
          <p className="text-xs text-slate-500">
            {request.target} · {request.category} · {request.priority} priority · raised{" "}
            {formatDate(request.raisedOn)}
          </p>
          {request.resolutionNote ? (
            <p className="text-xs text-slate-600">Resolution: {request.resolutionNote}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Published estate announcements for a development. */
export function EstateAnnouncements({
  announcements,
}: {
  announcements: EstateAnnouncementView[];
}) {
  if (announcements.length === 0) {
    return <SectionNote>No announcements have been published for this development.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {announcements.map((announcement) => (
        <li
          key={announcement.id}
          className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800">{announcement.title}</p>
            <AnnouncementStatusPill status={announcement.status} />
          </div>
          <p className="text-sm text-slate-600">{announcement.body}</p>
          <p className="text-xs text-slate-400">
            {announcement.category} · {formatDate(announcement.publishedOn)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Service-charge statements for the client. */
export function ServiceCharges({ charges }: { charges: ServiceChargeView[] }) {
  if (charges.length === 0) {
    return <SectionNote>No service-charge statements have been issued to this client.</SectionNote>;
  }
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Period</TableHeaderCell>
          <TableHeaderCell>Amount</TableHeaderCell>
          <TableHeaderCell>Due</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {charges.map((charge) => (
          <TableRow key={charge.id}>
            <TableCell className="text-sm font-medium text-slate-800">
              {charge.periodLabel}
            </TableCell>
            <TableCell className="whitespace-nowrap text-sm">
              {formatCurrencyFull(charge.amount)}
            </TableCell>
            <TableCell className="whitespace-nowrap text-sm">
              {formatDate(charge.dueDate)}
            </TableCell>
            <TableCell>
              <ServiceChargeStatusPill status={charge.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Shared and private estate assets. */
export function EstateAssets({ assets }: { assets: EstateAssetView[] }) {
  if (assets.length === 0) {
    return <SectionNote>No estate assets have been recorded for this development.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {assets.map((asset) => (
        <li
          key={asset.id}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0"
        >
          <div>
            <p className="text-sm font-medium text-slate-800">{asset.name}</p>
            <p className="text-xs text-slate-500">
              {asset.category} · {asset.location}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={asset.shared ? "info" : "neutral"}>
              {asset.shared ? "Shared asset" : "Private"}
            </Badge>
            <EstateAssetStatusPill status={asset.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Management-transfer checklists. */
export function ManagementTransfers({ transfers }: { transfers: ManagementTransferView[] }) {
  if (transfers.length === 0) {
    return <SectionNote>No management transfer is in progress for this development.</SectionNote>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {transfers.map((transfer) => (
        <li key={transfer.id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-800">{transfer.type}</p>
              <p className="text-xs text-slate-500">
                {transfer.fromParty} → {transfer.toParty} · effective{" "}
                {formatDate(transfer.effectiveDate)}
              </p>
            </div>
            <ManagementTransferStatusPill status={transfer.status} />
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {transfer.checklist.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"
              >
                <span>{item.label}</span>
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {item.status.replace(/_/g, " ")}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
