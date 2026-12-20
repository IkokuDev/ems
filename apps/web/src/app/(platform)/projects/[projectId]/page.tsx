import Link from "next/link";
import { notFound } from "next/navigation";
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
import { ProjectHealthBadge, ProjectStatusBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import {
  decimalToNumber,
  fetchMembers,
  fetchProject,
  fetchProjectTeam,
  isApiError,
} from "@/lib/api";
import type { MemberRecord } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import { PROJECT_ROLE_LABELS, PROJECT_TYPE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  ArchiveProjectButton,
  AssignProjectMemberForm,
  EditProjectForm,
  RemoveProjectMemberButton,
} from "../../_live/project-forms";
import { DemoProjectDetail } from "./demo-project";

export const metadata = {
  title: "Project — Estate Developer–Client Platform",
};

export default function ProjectDetailPage({ params }: { params: Promise<{ projectId: string }> }) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    return <DemoProjectDetail params={params} />;
  }

  return <LiveProjectDetail params={params} />;
}

function detailLine(label: string, value: string | null): string {
  return value === null || value === "" ? `${label}: —` : `${label}: ${value}`;
}

async function LiveProjectDetail({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "project:read")) {
    return <AccessNotice scope="project records" />;
  }

  const result = await fetchProject(session, projectId).catch((error: unknown) => {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  });
  const { project } = result;

  const canUpdate = hasPermission(session, "project:update");
  const canDelete = hasPermission(session, "project:delete");
  const canReadMembers = hasPermission(session, "member:read");
  const canReadSiteUpdates = hasPermission(session, "site_update:read");
  const canReadFinance = hasPermission(session, "finance:read");
  const canReadReports = hasPermission(session, "report:read");
  const canReadDocuments = hasPermission(session, "document:read");
  const canReadClients = hasPermission(session, "client:read");
  const canReadEstate = hasPermission(session, "estate:read");

  const { members: team } = await fetchProjectTeam(session, projectId);
  const organisationMembers: MemberRecord[] = canReadMembers
    ? (await fetchMembers(session)).members
    : [];

  const candidates = organisationMembers
    .filter((member) => !team.some((entry) => entry.userId === member.user.id))
    .map((member) => ({
      userId: member.user.id,
      label: member.user.name ?? member.user.email,
    }));

  const address = [project.addressLine, project.city, project.region, project.country]
    .filter((part): part is string => Boolean(part))
    .join(", ");

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/projects" className="text-sm font-medium text-brand-700 hover:underline">
          ← Back to projects
        </Link>
      </div>

      <PageHeader
        eyebrow={project.code ? `Project ${project.code}` : "Project"}
        title={project.name}
        description={`${PROJECT_TYPE_LABELS[project.type]} · ${address || "Location not recorded"}`}
        actions={
          <>
            <Link
              href={`/projects/${project.id}/structure`}
              className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Delivery structure
            </Link>
            <Link
              href={`/projects/${project.id}/schedule`}
              className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Delivery schedule
            </Link>
            {canReadSiteUpdates ? (
              <Link
                href={`/projects/${project.id}/site-updates`}
                className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Site updates
              </Link>
            ) : null}
            {canReadFinance ? (
              <Link
                href={`/projects/${project.id}/finance`}
                className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Budget and finance
              </Link>
            ) : null}
            {canReadReports ? (
              <Link
                href={`/projects/${project.id}/reports`}
                className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Reports
              </Link>
            ) : null}
            {canReadDocuments ? (
              <Link
                href={`/projects/${project.id}/documents`}
                className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Documents
              </Link>
            ) : null}
            {canReadClients ? (
              <Link
                href={`/projects/${project.id}/client-relations`}
                className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Client relations
              </Link>
            ) : null}
            {canReadEstate ? (
              <Link
                href={`/projects/${project.id}/estate-operations`}
                className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Estate operations
              </Link>
            ) : null}
            <ProjectStatusBadge status={project.status} />
            <ProjectHealthBadge health={project.health} />
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Budget"
          value={
            project.budgetAmount === null
              ? "—"
              : formatCurrencyFull(decimalToNumber(project.budgetAmount) ?? 0, project.currency)
          }
          hint={project.currency}
        />
        <StatCard label="Project team" value={formatNumber(team.length)} hint="Named people" />
        <StatCard
          label="Start"
          value={project.startDate ? formatDate(project.startDate) : "—"}
          hint={detailLine("Manager", project.manager?.name ?? project.manager?.email ?? null)}
        />
        <StatCard
          label="Target completion"
          value={project.targetCompletionDate ? formatDate(project.targetCompletionDate) : "—"}
          hint={
            project.actualCompletionDate
              ? `Completed ${formatDate(project.actualCompletionDate)}`
              : "In progress"
          }
        />
      </section>

      {project.description ? (
        <Card className="text-sm text-slate-600">{project.description}</Card>
      ) : null}

      {canUpdate ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Project record"
            title="Details, location, and schedule"
            description="Location coordinates are stored together, or not at all. Budget amounts use the project's own currency."
          />
          <Card>
            <EditProjectForm project={project} members={organisationMembers} />
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Project team"
          title="Who is on this project"
          description="Project roles describe a person's part in a single project, separate from their organisation role."
        />

        <Card className="p-0">
          {team.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No one is assigned to this project yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Project role</TableHeaderCell>
                  <TableHeaderCell>Primary contact</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {team.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <p className="font-medium text-slate-800">
                        {member.user.name ?? member.user.email}
                      </p>
                      <p className="text-xs text-slate-500">{member.user.email}</p>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {PROJECT_ROLE_LABELS[member.projectRole]}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {member.isPrimary ? "Yes" : "No"}
                    </TableCell>
                    {canUpdate ? (
                      <TableCell className="text-right">
                        <RemoveProjectMemberButton member={member} />
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {canUpdate ? (
          <Card>
            <AssignProjectMemberForm projectId={project.id} candidates={candidates} />
          </Card>
        ) : null}
      </section>

      {canDelete ? (
        <section className="flex flex-col gap-3 border-t border-slate-200 pt-6">
          <h2 className="text-sm font-semibold text-slate-900">Archive</h2>
          <p className="text-sm text-slate-500">
            Archiving removes the project from the portfolio. Records are retained, not deleted.
          </p>
          <ArchiveProjectButton projectId={project.id} projectName={project.name} />
        </section>
      ) : null}
    </div>
  );
}
