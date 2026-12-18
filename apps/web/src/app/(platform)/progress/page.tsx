/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Avatar, Badge, Card, StatCard } from "@ems/ui";
import { cn } from "@ems/ui";
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import { demoProjects, getProgressUpdates, teamMemberName } from "@/demo";
import { formatDate, formatNumber } from "@/lib/format";

export const metadata = {
  title: "Site progress updates — Estate Developer–Client Platform",
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string | string[] }>;
}) {
  const params = await searchParams;
  const selectedProjectId = firstParam(params.project);
  const selectedProject = selectedProjectId
    ? demoProjects.find((project) => project.id === selectedProjectId)
    : undefined;
  const updates = getProgressUpdates(selectedProject?.id);
  const sharedCount = updates.filter((update) => update.sharedWithClient).length;
  const photoCount = updates.reduce((sum, update) => sum + update.photos.length, 0);
  const workforce = updates.reduce((sum, update) => sum + update.workforceOnSite, 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Site progress"
        title="Progress updates from site"
        description="Site teams record progress against the programme with notes, workforce figures, and photos. Approved updates can be shared with the client."
      />

      <DemoBanner />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/progress"
          className={cn(
            "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
            selectedProject === undefined
              ? "bg-brand-600 text-white"
              : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
          )}
        >
          All projects
        </Link>
        {demoProjects.map((project) => (
          <Link
            key={project.id}
            href={`/progress?project=${project.id}`}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              selectedProject?.id === project.id
                ? "bg-brand-600 text-white"
                : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
            )}
          >
            {project.code}
          </Link>
        ))}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Updates"
          value={updates.length}
          hint={selectedProject?.name ?? "All projects"}
        />
        <StatCard label="Shared with clients" value={sharedCount} hint="Visible in the portal" />
        <StatCard label="Site photos" value={photoCount} hint="Attached to updates" />
        <StatCard
          label="Workforce recorded"
          value={formatNumber(workforce)}
          hint="Sum of updates shown"
        />
      </section>

      <div className="flex flex-col gap-4">
        {updates.map((update) => {
          const project = demoProjects.find((item) => item.id === update.projectId);
          return (
            <Card key={update.id} className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900">{update.title}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {project ? (
                      <Link
                        href={`/projects/${project.id}`}
                        className="font-medium text-brand-700 hover:underline"
                      >
                        {project.name}
                      </Link>
                    ) : null}
                    <span>·</span>
                    <span>{formatDate(update.date)}</span>
                    <span>·</span>
                    <span>{update.weather}</span>
                    <span>·</span>
                    <span>{formatNumber(update.workforceOnSite)} on site</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{update.progressPercent}% complete</Badge>
                  {update.sharedWithClient ? (
                    <Badge tone="success">Client visible</Badge>
                  ) : (
                    <Badge tone="warning">Internal only</Badge>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700">{update.summary}</p>

              {update.photos.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {update.photos.map((photo) => (
                    <figure
                      key={photo.id}
                      className="overflow-hidden rounded-xl border border-slate-200"
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        loading="lazy"
                        className="h-44 w-full object-cover"
                      />
                      <figcaption className="px-3 py-2 text-xs text-slate-500">
                        {photo.caption}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                <Avatar name={teamMemberName(update.authorId)} size="sm" />
                <span className="text-xs text-slate-500">
                  Recorded by{" "}
                  <span className="font-medium text-slate-700">
                    {teamMemberName(update.authorId)}
                  </span>
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
