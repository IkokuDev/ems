import { Fragment } from "react";
import {
  Avatar,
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
import { InvitationStatusBadge, MembershipRoleBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { dateOnly, fetchInvitations, fetchMembers } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate, formatNumber } from "@/lib/format";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  CreateInvitationForm,
  EditMemberForm,
  RemoveMemberButton,
  RevokeInvitationButton,
} from "../_live/team-forms";
import { DemoTeamPage } from "./demo-team";

export const metadata = {
  title: "Team — Estate Developer–Client Platform",
};

export default function TeamPage() {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    return <DemoTeamPage />;
  }

  return <LiveTeam />;
}

function lastSeen(value: string | null): string {
  const day = dateOnly(value);
  return day ? formatDate(day) : "Never";
}

async function LiveTeam() {
  const session = await requireLiveSession();

  if (!hasPermission(session, "member:read")) {
    return <AccessNotice scope="the staff directory" />;
  }

  const [{ members, assignableRoles }, { invitations }] = await Promise.all([
    fetchMembers(session),
    fetchInvitations(session),
  ]);

  const canManage = hasPermission(session, "member:manage");
  const canInvite = hasPermission(session, "member:invite");
  const pending = invitations.filter((invitation) => invitation.status === "PENDING");
  const ownerCount = members.filter((member) => member.role === "OWNER").length;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Staff directory"
        title="People and access"
        description="Everyone who can act in this organisation, the role that decides what they may do, and the invitations still waiting to be accepted."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Members" value={formatNumber(members.length)} hint="Active memberships" />
        <StatCard
          label="Pending invitations"
          value={formatNumber(pending.length)}
          hint="Not yet accepted"
        />
        <StatCard label="Owners" value={formatNumber(ownerCount)} hint="At least one is required" />
        <StatCard label="Your role" value={session.role} hint="Decides what you can change" />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Members"
          title="Staff and their organisation roles"
          description="A person's organisation role applies everywhere. Project roles are set per project, further down each project's own page."
        />

        <Card className="p-0">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Person</TableHeaderCell>
                <TableHeaderCell>Organisation role</TableHeaderCell>
                <TableHeaderCell>Job title</TableHeaderCell>
                <TableHeaderCell>Last signed in</TableHeaderCell>
                <TableHeaderCell>Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {members.map((member) => {
                const isSelf = member.userId === session.userId;
                const displayName = member.user.name ?? member.user.email;

                return (
                  <Fragment key={member.id}>
                    <TableRow>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar name={displayName} size="sm" />
                          <div>
                            <p className="font-medium text-slate-800">
                              {displayName}
                              {isSelf ? (
                                <span className="ml-2 text-xs text-slate-400">You</span>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-500">{member.user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <MembershipRoleBadge role={member.role} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {member.jobTitle ?? "—"}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {lastSeen(member.user.lastSignedInAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {canManage && !isSelf ? (
                          <RemoveMemberButton membershipId={member.id} memberName={displayName} />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={5}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Change {displayName}&rsquo;s role or job title
                            </summary>
                            <div className="mt-3">
                              <EditMemberForm member={member} assignableRoles={assignableRoles} />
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
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Invitations"
          title="Invite someone to this organisation"
          description="An invitation sets the role the person will hold. The accept link is shown once; only a hash of it is stored."
        />

        {canInvite ? (
          <Card>
            <CreateInvitationForm assignableRoles={assignableRoles} />
          </Card>
        ) : (
          <Card className="text-sm text-slate-600">
            Your role can view the directory but cannot invite people.
          </Card>
        )}

        <Card className="p-0">
          {invitations.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No invitations have been created for this organisation.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Email</TableHeaderCell>
                  <TableHeaderCell>Role</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Expires</TableHeaderCell>
                  <TableHeaderCell>Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invitations.map((invitation) => (
                  <TableRow key={invitation.id}>
                    <TableCell className="font-medium text-slate-800">{invitation.email}</TableCell>
                    <TableCell>
                      <MembershipRoleBadge role={invitation.role} />
                    </TableCell>
                    <TableCell>
                      <InvitationStatusBadge status={invitation.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {formatDate(invitation.expiresAt.slice(0, 10))}
                    </TableCell>
                    <TableCell className="text-right">
                      {canInvite && invitation.status === "PENDING" ? (
                        <RevokeInvitationButton
                          invitationId={invitation.id}
                          email={invitation.email}
                        />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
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
