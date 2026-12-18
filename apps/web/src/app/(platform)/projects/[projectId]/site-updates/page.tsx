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
import { fetchProject, fetchProjectSiteUpdates, isApiError } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate, formatNumber } from "@/lib/format";
import { WEATHER_CONDITION_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  CreateSiteUpdateForm,
  DeleteSiteUpdateButton,
  EditSiteUpdateForm,
  ShareToggleButton,
} from "../../../_live/site-update-forms";

export const metadata = {
  title: "Site updates — Estate Developer–Client Platform",
};

/**
 * The progress notes filed from site against one project. The presentation
 * build has no real site-update records, so this route sends visitors back to
 * the demo dashboard.
 */
export default function ProjectSiteUpdatesPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveSiteUpdates params={params} />;
}

async function LiveSiteUpdates({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "site_update:read")) {
    return <AccessNotice scope="site updates" />;
  }

  const [projectResult, updatesResult] = await Promise.all([
    fetchProject(session, projectId).catch((error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        notFound();
      }
      throw error;
    }),
    fetchProjectSiteUpdates(session, projectId),
  ]);

  const { project } = projectResult;
  const { siteUpdates } = updatesResult;

  const canWrite = hasPermission(session, "site_update:create");
  const sharedCount = siteUpdates.filter((update) => update.sharedWithClient).length;
  const latest = siteUpdates[0] ?? null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/projects/${projectId}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to project
        </Link>
      </div>

      <PageHeader
        eyebrow="Site updates"
        title="Progress from site"
        description={`Updates filed against ${project.name}, each with the day's weather and workforce. Only updates marked as shared are shown to the client.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Updates" value={formatNumber(siteUpdates.length)} hint="Notes filed" />
        <StatCard label="Shared" value={formatNumber(sharedCount)} hint="Visible to the client" />
        <StatCard
          label="Latest"
          value={latest ? formatDate(latest.updateDate) : "—"}
          hint={latest ? latest.title : "No updates yet"}
        />
        <StatCard
          label="Workforce"
          value={latest ? formatNumber(latest.workforceOnSite) : "—"}
          hint="Most recent note"
        />
      </section>

      {canWrite ? <CreateSiteUpdateForm projectId={projectId} /> : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Notes"
          title="Filed updates"
          description="Newest first. A note's author is recorded but is never required, so it outlives their leaving the organisation."
        />

        <Card className="p-0">
          {siteUpdates.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No site updates have been filed for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Update</TableHeaderCell>
                  <TableHeaderCell>Weather</TableHeaderCell>
                  <TableHeaderCell>Workforce</TableHeaderCell>
                  <TableHeaderCell>Progress</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  {canWrite ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {siteUpdates.map((update) => (
                  <Fragment key={update.id}>
                    <TableRow>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatDate(update.updateDate)}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-slate-800">{update.title}</p>
                        <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-slate-500">
                          {update.summary}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {update.author
                            ? (update.author.name ?? update.author.email)
                            : "Author not recorded"}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {WEATHER_CONDITION_LABELS[update.weather]}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {formatNumber(update.workforceOnSite)}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {update.progressPercent === null ? "—" : `${update.progressPercent}%`}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {update.sharedWithClient ? "Shared" : "Internal"}
                      </TableCell>
                      {canWrite ? (
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-1">
                            <ShareToggleButton projectId={projectId} update={update} />
                            <DeleteSiteUpdateButton
                              projectId={projectId}
                              siteUpdateId={update.id}
                              title={update.title}
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canWrite ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {update.title}
                            </summary>
                            <div className="mt-3">
                              <EditSiteUpdateForm projectId={projectId} update={update} />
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
    </div>
  );
}
