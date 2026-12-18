import Link from "next/link";
import { PROJECT_STATUSES } from "@ems/domain";
import type { ProjectStatus } from "@ems/domain";
import {
  Button,
  Card,
  SectionHeading,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import { ProjectHealthBadge, ProjectStatusBadge } from "@/components/live-status";
import { Field, inputClass, selectClass } from "@/components/form";
import { PageHeader } from "@/components/page-header";
import { decimalToNumber, fetchMembers, fetchProjects } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate } from "@/lib/format";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import { CreateProjectForm } from "../_live/project-forms";
import { DemoProjectsPage } from "./demo-projects";

export const metadata = {
  title: "Projects — Estate Developer–Client Platform",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    return <DemoProjectsPage />;
  }

  return <LiveProjects searchParams={searchParams} />;
}

function isProjectStatus(value: string | undefined): value is ProjectStatus {
  return value !== undefined && (PROJECT_STATUSES as readonly string[]).includes(value);
}

function projectLocation(city: string | null, region: string | null): string {
  const parts = [city, region].filter((part): part is string => Boolean(part));
  return parts.length === 0 ? "—" : parts.join(", ");
}

async function LiveProjects({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const session = await requireLiveSession();

  if (!hasPermission(session, "project:read")) {
    return <AccessNotice scope="the project portfolio" />;
  }

  const params = await searchParams;

  const search = params.search?.trim() ?? "";
  const status = isProjectStatus(params.status) ? params.status : undefined;

  const [{ projects }, { members }] = await Promise.all([
    fetchProjects(session, { search: search || undefined, status }),
    fetchMembers(session),
  ]);

  const currency = projects[0]?.currency ?? "NGN";
  const canCreate = hasPermission(session, "project:create");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Portfolio"
        title="Projects"
        description="Every development in this organisation, with its location, budget, and named manager."
      />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <Field label="Search" htmlFor="search" className="w-full sm:w-64">
          <input
            id="search"
            name="search"
            defaultValue={search}
            className={inputClass}
            placeholder="Name, code, or city"
          />
        </Field>
        <Field label="Status" htmlFor="status" className="w-full sm:w-48">
          <select id="status" name="status" defaultValue={status ?? ""} className={selectClass}>
            <option value="">All statuses</option>
            {PROJECT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {PROJECT_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" variant="secondary">
          Apply filters
        </Button>
      </form>

      {canCreate ? <CreateProjectForm members={members} currency={currency} /> : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title={projects.length === 1 ? "1 project" : `${projects.length} projects`}
          description="Projects are listed newest first. Open a project to edit its location, schedule, and team."
        />

        <Card className="p-0">
          {projects.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No project matches this view. Clear the filters, or add a project above.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Health</TableHeaderCell>
                  <TableHeaderCell>Location</TableHeaderCell>
                  <TableHeaderCell>Budget</TableHeaderCell>
                  <TableHeaderCell>Manager</TableHeaderCell>
                  <TableHeaderCell>Target</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell>
                      <Link
                        href={`/projects/${project.id}`}
                        className="font-medium text-slate-900 hover:text-brand-700"
                      >
                        {project.name}
                      </Link>
                      {project.code ? (
                        <span className="ml-2 text-xs text-slate-400">{project.code}</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {project.type.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell>
                      <ProjectStatusBadge status={project.status} />
                    </TableCell>
                    <TableCell>
                      <ProjectHealthBadge health={project.health} />
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {projectLocation(project.city, project.region)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {project.budgetAmount === null
                        ? "—"
                        : formatCurrencyFull(
                            decimalToNumber(project.budgetAmount) ?? 0,
                            project.currency,
                          )}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {project.manager
                        ? (project.manager.name ?? project.manager.email)
                        : "Unassigned"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {project.targetCompletionDate
                        ? formatDate(project.targetCompletionDate)
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
