import { Fragment } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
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
import { PortalAccessBadge, StakeholderRelationshipBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { fetchMembers, fetchProjects, fetchStakeholders } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate, formatNumber } from "@/lib/format";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddStakeholderForm,
  DeleteStakeholderButton,
  EditStakeholderForm,
  GrantAccessForm,
  RevokeAccessButton,
} from "../_live/client-forms";

export const metadata = {
  title: "Clients — Estate Developer–Client Platform",
};

/**
 * The organisation's client register.
 *
 * A stakeholder records who someone is to a development — a homeowner, an
 * off-plan buyer, an investor. Portal access is a separate, explicit grant that
 * links a member account, so a relationship can exist without any access being
 * given. The presentation build has no real register, so this route sends
 * visitors back to the demo dashboard.
 */
export default function ClientsPage() {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveClients />;
}

async function LiveClients() {
  const session = await requireLiveSession();

  if (!hasPermission(session, "client:read")) {
    return <AccessNotice scope="the client register" />;
  }

  const canManage = hasPermission(session, "client:manage");
  const canReadMembers = hasPermission(session, "member:read");

  const [{ stakeholders }, { projects }, membersResponse] = await Promise.all([
    fetchStakeholders(session),
    canManage ? fetchProjects(session) : Promise.resolve({ projects: [] }),
    canManage && canReadMembers ? fetchMembers(session) : Promise.resolve(null),
  ]);

  const members = membersResponse?.members ?? [];
  const projectOptions = projects.map((project) => ({
    id: project.id,
    name: project.name,
    code: project.code,
  }));

  const withAccess = stakeholders.filter((stakeholder) => stakeholder.accessGrantedAt !== null);
  const projectsRepresented = new Set(stakeholders.map((stakeholder) => stakeholder.projectId))
    .size;
  const relationships = new Set(stakeholders.map((stakeholder) => stakeholder.relationship)).size;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Client register"
        title="Clients and portal access"
        description="Everyone connected to a development, the relationship they hold, and whether they have been given portal access. A relationship records who someone is; portal access is granted separately, once their account is linked."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Clients"
          value={formatNumber(stakeholders.length)}
          hint="Across the register"
        />
        <StatCard
          label="Portal access"
          value={formatNumber(withAccess.length)}
          hint="Linked and granted"
        />
        <StatCard
          label="Projects represented"
          value={formatNumber(projectsRepresented)}
          hint="With at least one client"
        />
        <StatCard
          label="Relationships"
          value={formatNumber(relationships)}
          hint="Distinct relationship types"
        />
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Add a client"
            title="Record a new relationship"
            description="A client belongs to a project. Portal access is not granted here — add the person, then link their account and grant access when they are ready."
          />

          {projectOptions.length === 0 ? (
            <Card className="text-sm text-slate-600">
              There are no projects to attach a client to yet. Create a project first.
            </Card>
          ) : (
            <Card>
              <AddStakeholderForm projects={projectOptions} />
            </Card>
          )}
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title="Everyone connected to a development"
          description="Portal access shows whether the person can sign in to see their unit, shared updates, and their own records."
        />

        <Card className="p-0">
          {stakeholders.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No clients are on the register yet.
              {canManage ? " Add the first one above." : ""}
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Relationship</TableHeaderCell>
                  <TableHeaderCell>Portal access</TableHeaderCell>
                  <TableHeaderCell>Added</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {stakeholders.map((stakeholder) => {
                  const hasAccess = stakeholder.accessGrantedAt !== null;

                  return (
                    <Fragment key={stakeholder.id}>
                      <TableRow>
                        <TableCell>
                          <p className="font-medium text-slate-800">{stakeholder.name}</p>
                          <p className="text-xs text-slate-500">{stakeholder.email}</p>
                          {stakeholder.phone ? (
                            <p className="text-xs text-slate-400">{stakeholder.phone}</p>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          <Link
                            href={`/projects/${stakeholder.projectId}`}
                            className="hover:text-brand-700"
                          >
                            {stakeholder.project.code
                              ? `${stakeholder.project.code} · ${stakeholder.project.name}`
                              : stakeholder.project.name}
                          </Link>
                          {stakeholder.unit ? (
                            <span className="mt-0.5 block text-xs text-slate-400">
                              Unit {stakeholder.unit.name}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <StakeholderRelationshipBadge relationship={stakeholder.relationship} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <PortalAccessBadge hasAccess={hasAccess} />
                            {hasAccess ? (
                              <span className="text-xs text-slate-400">
                                {stakeholder.user
                                  ? (stakeholder.user.name ?? stakeholder.user.email)
                                  : "Linked account"}
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {formatDate(stakeholder.createdAt.slice(0, 10))}
                        </TableCell>
                        {canManage ? (
                          <TableCell className="text-right align-top">
                            <div className="flex flex-col items-end gap-1">
                              <DeleteStakeholderButton
                                stakeholderId={stakeholder.id}
                                name={stakeholder.name}
                              />
                              {hasAccess ? (
                                <RevokeAccessButton stakeholderId={stakeholder.id} />
                              ) : null}
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>

                      {canManage ? (
                        <TableRow className="bg-slate-50/70">
                          <TableCell colSpan={6}>
                            <div className="flex flex-col gap-4">
                              {!hasAccess && canReadMembers ? (
                                <div>
                                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Portal access
                                  </p>
                                  <GrantAccessForm stakeholder={stakeholder} members={members} />
                                </div>
                              ) : null}

                              <details>
                                <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                  Edit {stakeholder.name}&rsquo;s details
                                </summary>
                                <div className="mt-3">
                                  <EditStakeholderForm stakeholder={stakeholder} />
                                </div>
                              </details>
                            </div>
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
    </div>
  );
}
