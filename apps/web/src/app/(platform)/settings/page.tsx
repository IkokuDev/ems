import { redirect } from "next/navigation";
import { Card, SectionHeading, StatCard } from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import { MembershipRoleBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { fetchOrganisation } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatNumber } from "@/lib/format";
import { hasPermission, requireLiveSession } from "@/lib/session";
import { OrganisationForm } from "../_live/organisation-forms";

export const metadata = {
  title: "Settings — Estate Developer–Client Platform",
};

/**
 * Organisation settings. The presentation build has no real organisation, so
 * this route sends visitors back to the demo dashboard.
 */
export default function SettingsPage() {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveSettings />;
}

async function LiveSettings() {
  const session = await requireLiveSession();

  if (!hasPermission(session, "organisation:read")) {
    return <AccessNotice scope="organisation settings" />;
  }

  const { organisation, counts } = await fetchOrganisation(session);
  const canUpdate = hasPermission(session, "organisation:update");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Settings"
        title="Organisation profile"
        description="How this organisation is identified across the platform, and the defaults its money and dates are reported in."
        actions={<MembershipRoleBadge role={session.role} />}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Members"
          value={formatNumber(counts.members)}
          hint={`${counts.owners} owners`}
        />
        <StatCard
          label="Projects"
          value={formatNumber(counts.projects)}
          hint="In this organisation"
        />
        <StatCard
          label="Pending invitations"
          value={formatNumber(counts.pendingInvitations)}
          hint="Not yet accepted"
        />
        <StatCard label="Identifier" value={organisation.currency} hint={organisation.timezone} />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Profile"
          title="Organisation details"
          description="These values are used on documents, reports, and the client portal as later phases are delivered."
        />
        <Card>
          {canUpdate ? (
            <OrganisationForm organisation={organisation} />
          ) : (
            <p className="text-sm text-slate-600">
              Your role can view these settings but not change them. An owner or administrator can
              edit them.
            </p>
          )}
        </Card>
      </section>
    </div>
  );
}
