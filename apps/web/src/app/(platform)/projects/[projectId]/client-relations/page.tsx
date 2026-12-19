import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Card,
  ProgressBar,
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
  HandoverStatusBadge,
  InspectionStatusBadge,
  IssueStatusBadge,
} from "@/components/live-status";
import {
  fetchProject,
  fetchProjectHandover,
  fetchProjectInspections,
  fetchProjectIssues,
  fetchProjectStructure,
  fetchStakeholders,
  isApiError,
} from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate, formatNumber } from "@/lib/format";
import { CLIENT_ISSUE_CATEGORY_LABELS, INSPECTION_TYPE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddHandoverStepForm,
  DeleteHandoverStepButton,
  DeleteInspectionButton,
  DeleteIssueButton,
  RaiseIssueForm,
  RespondToIssueForm,
  ScheduleInspectionForm,
  UpdateHandoverStepForm,
  UpdateInspectionForm,
} from "../../../_live/client-relations-forms";
import type { UnitOption } from "../../../_live/client-relations-forms";

export const metadata = {
  title: "Client relations — Estate Developer–Client Platform",
};

/**
 * A project's client-relations screen.
 *
 * This is the staff side of the portal: the questions a client has raised, the
 * inspections carried out on their unit, and their handover checklist. A
 * client reads the same records through the portal, scoped to their own
 * relationship. The presentation build has no live records, so this route
 * sends visitors back to the demo dashboard.
 */
export default function ClientRelationsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveClientRelations params={params} />;
}

async function LiveClientRelations({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "client:read")) {
    return <AccessNotice scope="client relations" />;
  }

  const canManage = hasPermission(session, "client:manage");

  const { project } = await fetchProject(session, projectId).catch((error: unknown) => {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  });

  const [{ stakeholders }, { issues }, { inspections }, handover] = await Promise.all([
    fetchStakeholders(session, projectId),
    fetchProjectIssues(session, projectId),
    fetchProjectInspections(session, projectId),
    fetchProjectHandover(session, projectId),
  ]);

  const structure = canManage ? await fetchProjectStructure(session, projectId) : null;
  const units: UnitOption[] = (structure?.structure.units ?? []).map((unit) => ({
    id: unit.id,
    name: unit.name,
  }));

  const clientName = (stakeholderId: string | null): string => {
    if (!stakeholderId) {
      return "Unassigned";
    }
    return stakeholders.find((entry) => entry.id === stakeholderId)?.name ?? "Unknown client";
  };

  const openIssues = issues.filter(
    (issue) => issue.status === "OPEN" || issue.status === "IN_PROGRESS",
  );
  const scheduledInspections = inspections.filter(
    (inspection) => inspection.status === "SCHEDULED" || inspection.status === "IN_PROGRESS",
  );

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
        eyebrow="Client relations"
        title={project.name}
        description="The questions clients have raised, the inspections on their units, and their handover checklists. Everything here is scoped to this project and this organisation."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open issues"
          value={formatNumber(openIssues.length)}
          hint={`${formatNumber(issues.length)} raised in total`}
        />
        <StatCard
          label="Inspections open"
          value={formatNumber(scheduledInspections.length)}
          hint={`${formatNumber(inspections.length)} recorded`}
        />
        <StatCard
          label="Handover"
          value={`${handover.summary.percentComplete}%`}
          hint={`${handover.summary.complete} of ${handover.summary.total} steps complete`}
        />
        <StatCard
          label="Clients"
          value={formatNumber(stakeholders.length)}
          hint="On this project"
        />
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Log an issue"
            title="Record a question or issue for a client"
            description="Use this when a client raises something off the portal, so their record stays complete."
          />
          {stakeholders.length === 0 ? (
            <Card className="text-sm text-slate-600">
              Add a client to this project on the{" "}
              <Link href="/clients" className="font-medium text-brand-700 hover:underline">
                client register
              </Link>{" "}
              first.
            </Card>
          ) : (
            <Card>
              <RaiseIssueForm projectId={project.id} stakeholders={stakeholders} />
            </Card>
          )}
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Issues"
          title="Questions and issues"
          description="A client sees only their own issues through the portal. Answers recorded here appear against the client's issue."
        />

        <Card className="p-0">
          {issues.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No issues have been raised yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Issue</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Raised</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {issues.map((issue) => (
                  <Fragment key={issue.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{issue.title}</p>
                        {issue.body ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">{issue.body}</p>
                        ) : null}
                        {issue.response ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-600">
                            Response: {issue.response}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(issue.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {CLIENT_ISSUE_CATEGORY_LABELS[issue.category]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <IssueStatusBadge status={issue.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatDate(issue.createdAt.slice(0, 10))}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteIssueButton
                            projectId={project.id}
                            issueId={issue.id}
                            title={issue.title}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Respond to {issue.title}
                            </summary>
                            <div className="mt-3">
                              <RespondToIssueForm projectId={project.id} issue={issue} />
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

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Inspections"
          title="Inspections"
          description="An inspection is tied to a unit and optionally to the client it concerns. A clean completion cannot leave open snags behind."
        />

        {canManage ? (
          <Card>
            <ScheduleInspectionForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholders}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {inspections.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No inspections have been recorded yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Inspection</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Scheduled</TableHeaderCell>
                  <TableHeaderCell>Snags</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {inspections.map((inspection) => (
                  <Fragment key={inspection.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">
                          {INSPECTION_TYPE_LABELS[inspection.inspectionType]}
                        </p>
                        {inspection.inspectorName ? (
                          <p className="text-xs text-slate-500">{inspection.inspectorName}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {inspection.unit ? inspection.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(inspection.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {inspection.scheduledFor
                          ? formatDate(inspection.scheduledFor.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatNumber(inspection.openSnags)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <InspectionStatusBadge status={inspection.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteInspectionButton
                            projectId={project.id}
                            inspectionId={inspection.id}
                            label={INSPECTION_TYPE_LABELS[inspection.inspectionType]}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Update this inspection
                            </summary>
                            <div className="mt-3">
                              <UpdateInspectionForm
                                projectId={project.id}
                                inspection={inspection}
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

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Handover"
          title="Handover checklist"
          description="The steps a client works through before they take possession. Not-applicable steps are excluded from the progress shown to the client."
        />

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {handover.summary.complete} of {handover.summary.total} steps complete
            </span>
            <span className="text-xs text-slate-400">
              {handover.summary.outstanding} outstanding
            </span>
          </div>
          {handover.summary.total > 0 ? (
            <ProgressBar
              value={handover.summary.percentComplete}
              tone="success"
              label="Handover progress"
            />
          ) : null}
        </Card>

        {canManage ? (
          <Card>
            <AddHandoverStepForm projectId={project.id} stakeholders={stakeholders} />
          </Card>
        ) : null}

        <Card className="flex flex-col gap-3">
          {handover.items.length === 0 ? (
            <p className="text-sm text-slate-500">
              The checklist has no steps yet.
              {canManage ? " Add the first one above." : ""}
            </p>
          ) : (
            handover.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {item.sequence}. {item.label}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.owner ? `Owner: ${item.owner}` : "No owner recorded"}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <HandoverStatusBadge status={item.status} />
                    {canManage ? (
                      <DeleteHandoverStepButton
                        projectId={project.id}
                        handoverItemId={item.id}
                        label={item.label}
                      />
                    ) : null}
                  </div>
                </div>

                {canManage ? <UpdateHandoverStepForm projectId={project.id} item={item} /> : null}
              </div>
            ))
          )}
        </Card>
      </section>
    </div>
  );
}
