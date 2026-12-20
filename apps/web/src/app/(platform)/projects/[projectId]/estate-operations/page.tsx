import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Card,
  SectionHeading,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import { PageHeader } from "@/components/page-header";
import {
  EstateAnnouncementStatusBadge,
  EstateAssetStatusBadge,
  ManagementTransferItemStatusBadge,
  ManagementTransferStatusBadge,
  ServiceChargeStatusBadge,
  ServiceRequestPriorityBadge,
  ServiceRequestStatusBadge,
} from "@/components/live-status";
import {
  decimalToNumber,
  fetchMembers,
  fetchProject,
  fetchProjectEstateAnnouncements,
  fetchProjectEstateAssets,
  fetchProjectManagementTransfers,
  fetchProjectServiceCharges,
  fetchProjectServiceRequests,
  fetchProjectStructure,
  fetchStakeholders,
  isApiError,
} from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import {
  ESTATE_ANNOUNCEMENT_CATEGORY_LABELS,
  ESTATE_ANNOUNCEMENT_STATUS_LABELS,
  ESTATE_ASSET_CATEGORY_LABELS,
  MANAGEMENT_TRANSFER_STATUS_LABELS,
  MANAGEMENT_TRANSFER_TYPE_LABELS,
} from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AcknowledgeServiceRequestButton,
  AddTransferItemForm,
  ArchiveAnnouncementButton,
  AssignServiceRequestForm,
  CancelManagementTransferForm,
  CancelServiceRequestForm,
  CloseServiceRequestButton,
  CompleteManagementTransferForm,
  CreateEstateAssetForm,
  CreateManagementTransferForm,
  CreateServiceChargeForm,
  DeleteAnnouncementButton,
  DeleteEstateAssetButton,
  DeleteManagementTransferButton,
  DeleteServiceChargeButton,
  DeleteServiceRequestButton,
  DraftAnnouncementForm,
  EditAnnouncementForm,
  EditEstateAssetForm,
  EditManagementTransferForm,
  EditServiceChargeForm,
  EditServiceRequestForm,
  IssueServiceChargeButton,
  PayServiceChargeButton,
  PublishAnnouncementButton,
  RaiseServiceRequestForm,
  ResolveServiceRequestForm,
  StartManagementTransferButton,
  UpdateTransferItemForm,
  VoidServiceChargeButton,
} from "../../../_live/estate-forms";
import type { EstateOption } from "../../../_live/estate-forms";

export const metadata = {
  title: "Estate operations — Estate Developer–Client Platform",
};

/**
 * A project's estate-operations screen.
 *
 * The shared assets everyone holds an interest in, the jobs raised against them
 * or against a resident's unit, the notices residents receive, the service
 * charges raised on a unit, and the handover of responsibility between the
 * developer, the residents, and whoever maintains the estate next. A client
 * reads a scoped subset of the same records through the portal. The
 * presentation build has no live records, so this route sends visitors back to
 * the demo dashboard.
 */
export default function EstateOperationsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveEstateOperations params={params} />;
}

async function LiveEstateOperations({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "estate:read")) {
    return <AccessNotice scope="estate operations" />;
  }

  const canManage = hasPermission(session, "estate:manage");

  const { project } = await fetchProject(session, projectId).catch((error: unknown) => {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  });

  const [
    { estateAssets },
    serviceRequestResponse,
    { estateAnnouncements },
    serviceChargeResponse,
    { managementTransfers },
    { stakeholders },
  ] = await Promise.all([
    fetchProjectEstateAssets(session, projectId),
    fetchProjectServiceRequests(session, projectId),
    fetchProjectEstateAnnouncements(session, projectId),
    fetchProjectServiceCharges(session, projectId),
    fetchProjectManagementTransfers(session, projectId),
    fetchStakeholders(session, projectId),
  ]);

  const serviceRequests = serviceRequestResponse.serviceRequests;
  const serviceRequestSummary = serviceRequestResponse.summary;
  const serviceCharges = serviceChargeResponse.serviceCharges;
  const serviceChargeSummary = serviceChargeResponse.summary;

  const structure = canManage ? await fetchProjectStructure(session, projectId) : null;
  const buildings: EstateOption[] = (structure?.structure.buildings ?? []).map((building) => ({
    id: building.id,
    name: building.name,
  }));
  const units: EstateOption[] = (structure?.structure.units ?? []).map((unit) => ({
    id: unit.id,
    name: unit.name,
  }));

  const assetOptions: EstateOption[] = estateAssets.map((asset) => ({
    id: asset.id,
    name: asset.name,
  }));

  const stakeholderOptions: EstateOption[] = stakeholders.map((stakeholder) => ({
    id: stakeholder.id,
    name: stakeholder.name,
  }));

  const assignees: EstateOption[] = hasPermission(session, "member:read")
    ? (await fetchMembers(session)).members.map((member) => ({
        id: member.userId,
        name: member.user.name ?? member.user.email,
      }))
    : [];

  const transferSummary = managementTransfers.length;
  const transfersInProgress = managementTransfers.filter(
    (transfer) => transfer.status === "IN_PROGRESS",
  ).length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/projects/${project.id}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to {project.name}
        </Link>
      </div>

      <PageHeader
        eyebrow="Estate operations"
        title={project.name}
        description="Shared estate assets, service requests, resident notices, service-charge read models, and management transfers. Everything here is scoped to this project and this organisation."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Shared assets"
          value={formatNumber(estateAssets.length)}
          hint="Held in common, not owned by a unit"
        />
        <StatCard
          label="Open requests"
          value={formatNumber(serviceRequestSummary.outstanding)}
          hint={`${formatNumber(serviceRequestSummary.total)} raised in total`}
        />
        <StatCard
          label="Outstanding statements"
          value={formatNumber(serviceChargeSummary.outstanding)}
          hint={`${formatNumber(serviceChargeSummary.total)} drafted or issued`}
        />
        <StatCard
          label="Transfers"
          value={formatNumber(transferSummary)}
          hint={`${formatNumber(transfersInProgress)} in progress`}
        />
      </section>

      {/* Shared assets ------------------------------------------------- */}

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Shared assets"
            title="Record a shared estate asset"
            description="A shared asset belongs to the estate, not to a private unit. A service request can be raised against it later."
          />
          <Card>
            <CreateEstateAssetForm projectId={project.id} buildings={buildings} />
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title="Shared estate assets"
          description="These are distinguishable from private units: they are held in common and never owned by a single resident."
        />

        <Card className="p-0">
          {estateAssets.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No shared assets are recorded yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Asset</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Location</TableHeaderCell>
                  <TableHeaderCell>Quantity</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {estateAssets.map((asset) => (
                  <Fragment key={asset.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{asset.name}</p>
                        {asset.building ? (
                          <p className="text-xs text-slate-500">{asset.building.name}</p>
                        ) : (
                          <p className="text-xs text-slate-500">Whole estate</p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {ESTATE_ASSET_CATEGORY_LABELS[asset.category]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <EstateAssetStatusBadge status={asset.status} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {asset.location ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatNumber(asset.quantity)}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteEstateAssetButton
                            projectId={project.id}
                            assetId={asset.id}
                            name={asset.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {asset.name}
                            </summary>
                            <div className="mt-3">
                              <EditEstateAssetForm
                                projectId={project.id}
                                asset={asset}
                                buildings={buildings}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* Service requests ---------------------------------------------- */}

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Service requests"
            title="Raise a request"
            description="Every request targets a private unit or a shared asset — never both, never neither. Residents raise their own through the portal."
          />
          <Card>
            <RaiseServiceRequestForm
              projectId={project.id}
              units={units}
              estateAssets={assetOptions}
              stakeholders={stakeholderOptions}
            />
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Requests"
          title="Service requests"
          description="What has been asked for, what is assigned, and how far it has got. A resident sees only their own requests through the portal."
        />

        <Card className="p-0">
          {serviceRequests.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No service requests have been raised.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Request</TableHeaderCell>
                  <TableHeaderCell>Target</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Assigned</TableHeaderCell>
                  <TableHeaderCell>Raised</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {serviceRequests.map((request) => (
                  <Fragment key={request.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{request.title}</p>
                        {request.description ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">
                            {request.description}
                          </p>
                        ) : null}
                        {request.resolutionNote ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-600">
                            Resolved: {request.resolutionNote}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {request.estateAsset ? (
                          <span>
                            {request.estateAsset.name}
                            <span className="ml-1 text-xs text-slate-400">shared</span>
                          </span>
                        ) : (
                          (request.unit?.name ?? "—")
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <ServiceRequestPriorityBadge priority={request.priority} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <ServiceRequestStatusBadge status={request.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {request.assignedTo
                          ? (request.assignedTo.name ?? request.assignedTo.email)
                          : "Unassigned"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatDate(request.createdAt.slice(0, 10))}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <div className="flex flex-col items-end gap-2">
                            {request.status === "SUBMITTED" ? (
                              <AcknowledgeServiceRequestButton
                                projectId={project.id}
                                requestId={request.id}
                              />
                            ) : null}
                            {request.status === "RESOLVED" ? (
                              <CloseServiceRequestButton
                                projectId={project.id}
                                requestId={request.id}
                              />
                            ) : null}
                            <DeleteServiceRequestButton
                              projectId={project.id}
                              requestId={request.id}
                              title={request.title}
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Work on {request.title}
                            </summary>
                            <div className="mt-3 flex flex-col gap-6">
                              <EditServiceRequestForm projectId={project.id} request={request} />
                              <AssignServiceRequestForm
                                projectId={project.id}
                                request={request}
                                assignees={assignees}
                              />
                              <ResolveServiceRequestForm projectId={project.id} request={request} />
                              {request.status !== "CANCELLED" && request.status !== "CLOSED" ? (
                                <CancelServiceRequestForm
                                  projectId={project.id}
                                  requestId={request.id}
                                />
                              ) : null}
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* Estate notices ------------------------------------------------ */}

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Notices"
            title="Draft a notice for residents"
            description="A draft is invisible to residents. Publishing it makes it readable through the portal."
          />
          <Card>
            <DraftAnnouncementForm projectId={project.id} />
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Notices"
          title="Estate notices"
          description="A resident reads only published notices, in the order they were published."
        />

        <Card className="p-0">
          {estateAnnouncements.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No notices have been drafted yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Notice</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Published</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {estateAnnouncements.map((announcement) => (
                  <Fragment key={announcement.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{announcement.title}</p>
                        <p className="mt-1 max-w-prose text-sm text-slate-500">
                          {announcement.body}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {ESTATE_ANNOUNCEMENT_CATEGORY_LABELS[announcement.category]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <EstateAnnouncementStatusBadge status={announcement.status} />
                          <span className="text-xs text-slate-400">
                            {ESTATE_ANNOUNCEMENT_STATUS_LABELS[announcement.status]}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {announcement.publishedAt
                          ? formatDate(announcement.publishedAt.slice(0, 10))
                          : "—"}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <div className="flex flex-col items-end gap-2">
                            {announcement.status === "DRAFT" ? (
                              <PublishAnnouncementButton
                                projectId={project.id}
                                announcementId={announcement.id}
                              />
                            ) : null}
                            {announcement.status === "PUBLISHED" ? (
                              <ArchiveAnnouncementButton
                                projectId={project.id}
                                announcementId={announcement.id}
                              />
                            ) : null}
                            <DeleteAnnouncementButton
                              projectId={project.id}
                              announcementId={announcement.id}
                              title={announcement.title}
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={5}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {announcement.title}
                            </summary>
                            <div className="mt-3">
                              <EditAnnouncementForm
                                projectId={project.id}
                                announcement={announcement}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* Service charges ----------------------------------------------- */}

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Service charges"
            title="Draft a service-charge statement"
            description="This is a read model: the period, amount, currency, and due date. It does not compute charges or reconcile payments."
          />
          <Card>
            <CreateServiceChargeForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholderOptions}
            />
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Statements"
          title="Service-charge statements"
          description="A resident sees only the statements raised on their own unit through the portal."
        />

        <Card className="p-0">
          {serviceCharges.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No statements have been drafted yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Period</TableHeaderCell>
                  <TableHeaderCell>Raised on</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {serviceCharges.map((charge) => {
                  const amount = decimalToNumber(charge.amount);
                  return (
                    <Fragment key={charge.id}>
                      <TableRow>
                        <TableCell className="whitespace-nowrap font-medium text-slate-800">
                          {charge.periodLabel}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {charge.unit?.name ?? charge.stakeholder?.name ?? "Whole estate"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {amount === null ? "—" : formatCurrencyFull(amount, charge.currency)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <ServiceChargeStatusBadge status={charge.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {charge.dueDate ? formatDate(charge.dueDate.slice(0, 10)) : "—"}
                        </TableCell>
                        {canManage ? (
                          <TableCell className="text-right align-top">
                            <div className="flex flex-col items-end gap-2">
                              {charge.status === "DRAFT" ? (
                                <IssueServiceChargeButton
                                  projectId={project.id}
                                  serviceChargeId={charge.id}
                                />
                              ) : null}
                              {charge.status === "ISSUED" ? (
                                <PayServiceChargeButton
                                  projectId={project.id}
                                  serviceChargeId={charge.id}
                                />
                              ) : null}
                              {charge.status === "DRAFT" || charge.status === "ISSUED" ? (
                                <VoidServiceChargeButton
                                  projectId={project.id}
                                  serviceChargeId={charge.id}
                                />
                              ) : null}
                              <DeleteServiceChargeButton
                                projectId={project.id}
                                serviceChargeId={charge.id}
                                periodLabel={charge.periodLabel}
                              />
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>

                      {canManage ? (
                        <TableRow className="bg-slate-50/70">
                          <TableCell colSpan={6}>
                            <details>
                              <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                Edit the {charge.periodLabel} statement
                              </summary>
                              <div className="mt-3">
                                <EditServiceChargeForm
                                  projectId={project.id}
                                  charge={charge}
                                  units={units}
                                  stakeholders={stakeholderOptions}
                                />
                              </div>
                            </details>
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* Management transfers ------------------------------------------ */}

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Management transfers"
            title="Draft a transfer of responsibility"
            description="Use this when the responsibility for the estate's shared assets passes between parties. A completed transfer is retained, never deleted."
          />
          <Card>
            <CreateManagementTransferForm projectId={project.id} />
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Transfers"
          title="Management transfers"
          description="Each transfer carries a checklist. Completing it records who held responsibility, from when, and preserves that history."
        />

        <Card className="p-0">
          {managementTransfers.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No transfers have been drafted yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Transfer</TableHeaderCell>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Checklist</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {managementTransfers.map((transfer) => (
                  <Fragment key={transfer.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">
                          {transfer.fromPartyName} → {transfer.toPartyName}
                        </p>
                        {transfer.effectiveDate ? (
                          <p className="text-xs text-slate-500">
                            Effective {formatDate(transfer.effectiveDate.slice(0, 10))}
                          </p>
                        ) : null}
                        {transfer.notes ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">
                            {transfer.notes}
                          </p>
                        ) : null}
                        {transfer.cancellationReason ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">
                            Cancelled: {transfer.cancellationReason}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {MANAGEMENT_TRANSFER_TYPE_LABELS[transfer.type]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <ManagementTransferStatusBadge status={transfer.status} />
                          <span className="text-xs text-slate-400">
                            {MANAGEMENT_TRANSFER_STATUS_LABELS[transfer.status]}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatNumber(transfer.checklist.complete)} of{" "}
                        {formatNumber(transfer.checklist.total)} steps
                        {transfer.checklist.outstanding > 0
                          ? ` · ${formatNumber(transfer.checklist.outstanding)} outstanding`
                          : ""}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <div className="flex flex-col items-end gap-2">
                            {transfer.status === "DRAFT" ? (
                              <StartManagementTransferButton
                                projectId={project.id}
                                transferId={transfer.id}
                              />
                            ) : null}
                            {transfer.status === "IN_PROGRESS" ? (
                              <CompleteManagementTransferForm
                                projectId={project.id}
                                transfer={transfer}
                              />
                            ) : null}
                            {transfer.status === "DRAFT" || transfer.status === "IN_PROGRESS" ? (
                              <CancelManagementTransferForm
                                projectId={project.id}
                                transferId={transfer.id}
                              />
                            ) : null}
                            <DeleteManagementTransferButton
                              projectId={project.id}
                              transferId={transfer.id}
                              label={`${transfer.fromPartyName} → ${transfer.toPartyName}`}
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>

                    <TableRow className="bg-slate-50/70">
                      <TableCell colSpan={5}>
                        <details>
                          <summary className="cursor-pointer text-xs font-medium text-slate-600">
                            Checklist and details for {transfer.fromPartyName} →{" "}
                            {transfer.toPartyName}
                          </summary>
                          <div className="mt-3 flex flex-col gap-6">
                            {transfer.items.length === 0 ? (
                              <p className="text-sm text-slate-500">
                                No checklist steps have been added yet.
                              </p>
                            ) : (
                              <ul className="flex flex-col gap-4">
                                {transfer.items.map((item) => (
                                  <li key={item.id} className="flex flex-col gap-2">
                                    <div className="flex items-center gap-2">
                                      <ManagementTransferItemStatusBadge status={item.status} />
                                      <span className="text-sm text-slate-700">{item.label}</span>
                                    </div>
                                    {canManage ? (
                                      <UpdateTransferItemForm
                                        projectId={project.id}
                                        transferId={transfer.id}
                                        item={item}
                                      />
                                    ) : null}
                                  </li>
                                ))}
                              </ul>
                            )}

                            {canManage ? (
                              <>
                                <AddTransferItemForm
                                  projectId={project.id}
                                  transferId={transfer.id}
                                />
                                <EditManagementTransferForm
                                  projectId={project.id}
                                  transfer={transfer}
                                />
                              </>
                            ) : null}
                          </div>
                        </details>
                      </TableCell>
                    </TableRow>
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
