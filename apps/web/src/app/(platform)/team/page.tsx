import Link from "next/link";
import {
  Avatar,
  Badge,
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
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import { demoProjects, demoTeam, getProject, teamMemberName } from "@/demo";

export const metadata = {
  title: "Team and responsibility — Estate Developer–Client Platform",
};

export default function TeamPage() {
  const departments = Array.from(new Set(demoTeam.map((member) => member.department)));
  const managers = demoProjects.map((project) => ({
    project,
    manager: teamMemberName(project.managerId),
  }));
  const averageUtilisation = Math.round(
    demoTeam.reduce((sum, member) => sum + member.utilisationPercent, 0) / demoTeam.length,
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Team and responsibility"
        title="Who owns what"
        description="Staff, roles, and project assignments. Responsibility is explicit so that every milestone, task, and approval has a named owner."
      />

      <DemoBanner />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Staff records"
          value={demoTeam.length}
          hint={`${departments.length} departments`}
        />
        <StatCard
          label="Active project managers"
          value={new Set(demoProjects.map((project) => project.managerId)).size}
          hint="Across the portfolio"
        />
        <StatCard
          label="Average utilisation"
          value={`${averageUtilisation}%`}
          hint="Recorded allocation"
        />
        <StatCard
          label="Projects with a named lead"
          value={`${demoProjects.length}/${demoProjects.length}`}
          hint="No unassigned projects"
        />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Departments"
          title="Organisation structure"
          description="Departments group responsibilities and drive default project access for the teams that belong to them."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => {
            const members = demoTeam.filter((member) => member.department === department);
            return (
              <Card key={department} className="flex flex-col gap-3">
                <h3 className="text-base font-semibold text-slate-900">{department}</h3>
                <p className="text-xs text-slate-500">
                  {members.length} {members.length === 1 ? "person" : "people"}
                </p>
                <ul className="flex flex-col gap-2">
                  {members.map((member) => (
                    <li key={member.id} className="flex items-center gap-3">
                      <Avatar name={member.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{member.name}</p>
                        <p className="truncate text-xs text-slate-500">{member.jobTitle}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Roster"
          title="Staff, roles, and assignments"
          description="Platform roles determine what a person can see and change. Hiding a button is never the only control — the API enforces the same rules."
        />
        <Card className="p-0">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Department</TableHeaderCell>
                <TableHeaderCell>Platform role</TableHeaderCell>
                <TableHeaderCell>Assigned projects</TableHeaderCell>
                <TableHeaderCell>Responsibility</TableHeaderCell>
                <TableHeaderCell>Utilisation</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {demoTeam.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar name={member.name} size="sm" />
                      <div>
                        <p className="font-medium text-slate-800">{member.name}</p>
                        <p className="text-xs text-slate-500">
                          {member.jobTitle} · {member.baseLocation}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">{member.department}</TableCell>
                  <TableCell>
                    <Badge tone={member.platformRole === "Owner" ? "info" : "neutral"}>
                      {member.platformRole}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {member.projectIds.slice(0, 3).map((projectId) => {
                        const project = getProject(projectId);
                        if (!project) return null;
                        return (
                          <Link
                            key={projectId}
                            href={`/projects/${projectId}`}
                            className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-200"
                          >
                            {project.code}
                          </Link>
                        );
                      })}
                      {member.projectIds.length > 3 ? (
                        <span className="px-1 text-xs text-slate-400">
                          +{member.projectIds.length - 3}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs text-xs text-slate-500">
                    {member.responsibilities.join(" · ")}
                  </TableCell>
                  <TableCell className="w-32">
                    <ProgressBar
                      value={member.utilisationPercent}
                      tone={
                        member.utilisationPercent >= 95
                          ? "danger"
                          : member.utilisationPercent >= 85
                            ? "warning"
                            : "brand"
                      }
                    />
                    <span className="mt-1 block text-xs tabular-nums text-slate-500">
                      {member.utilisationPercent}%
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Project leadership"
          title="Named accountability per project"
          description="Every project has one accountable manager, supported by a named team."
        />
        <Card className="p-0">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Project</TableHeaderCell>
                <TableHeaderCell>Manager</TableHeaderCell>
                <TableHeaderCell>Team size</TableHeaderCell>
                <TableHeaderCell>Location</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {managers.map(({ project, manager }) => (
                <TableRow key={project.id}>
                  <TableCell>
                    <Link
                      href={`/projects/${project.id}`}
                      className="font-medium text-slate-900 hover:text-brand-700"
                    >
                      {project.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm">{manager}</TableCell>
                  <TableCell className="text-sm text-slate-500">{project.teamIds.length}</TableCell>
                  <TableCell className="text-sm text-slate-500">
                    {project.location.city}, {project.location.region}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  );
}
