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
import { isDocumentExpired } from "@ems/domain";
import { AccessNotice } from "@/components/access-notice";
import { DocumentApprovalStatusBadge, DocumentStatusBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import {
  fetchProject,
  fetchProjectDocuments,
  fetchProjectSchedule,
  fetchProjectStructure,
  fetchStakeholders,
  isApiError,
} from "@/lib/api";
import type { DocumentRecord } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { DOCUMENT_CATEGORY_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddDocumentForm,
  DeleteDocumentButton,
  DocumentDecisionForm,
  DownloadVersionButton,
  EditDocumentForm,
  ShareDocumentButton,
  UploadVersionForm,
} from "../../../_live/document-forms";
import type { LinkedOptions } from "../../../_live/document-forms";

export const metadata = {
  title: "Documents — Estate Developer–Client Platform",
};

/**
 * A project's document register: the drawings, permits, certificates, and
 * contracts held against a development, their versions, and the approval and
 * sharing decisions taken against them.
 *
 * A file lives in a private bucket. Staff never receive the stored key — a
 * download exchanges it for a short-lived signed URL behind the scenes. A
 * document is issued to the client only once it has been approved, so the
 * portal never shows an unapproved file. The presentation build has no real
 * documents, so this route sends visitors back to the demo dashboard.
 */
export default function ProjectDocumentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveDocuments params={params} />;
}

/** The records a document may be filed against, offered as select options. */
function linkedOptionsFor(
  structure: Awaited<ReturnType<typeof fetchProjectStructure>> | null,
  schedule: Awaited<ReturnType<typeof fetchProjectSchedule>> | null,
  stakeholders: Awaited<ReturnType<typeof fetchStakeholders>> | null,
): LinkedOptions {
  return {
    projectPhases:
      structure?.structure.phases.map((phase) => ({ id: phase.id, name: phase.name })) ?? [],
    projectUnits:
      structure?.structure.units.map((unit) => ({ id: unit.id, name: unit.name })) ?? [],
    projectTasks: schedule?.schedule.tasks.map((task) => ({ id: task.id, name: task.name })) ?? [],
    stakeholders:
      stakeholders?.stakeholders.map((stakeholder) => ({
        id: stakeholder.id,
        name: stakeholder.name,
      })) ?? [],
  };
}

function linkChips(document: DocumentRecord): string[] {
  const chips: string[] = [];
  if (document.projectPhase) chips.push(`Phase: ${document.projectPhase.name}`);
  if (document.unit) chips.push(`Unit: ${document.unit.name}`);
  if (document.task) chips.push(`Task: ${document.task.name}`);
  if (document.stakeholder) chips.push(`Client: ${document.stakeholder.name}`);
  return chips;
}

async function LiveDocuments({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "document:read")) {
    return <AccessNotice scope="project documents" />;
  }

  const { project } = await fetchProject(session, projectId).catch((error: unknown) => {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  });

  const canUpload = hasPermission(session, "document:upload");
  const canManage = hasPermission(session, "document:manage");
  const canReadSchedule = hasPermission(session, "project:read");
  const canReadClients = hasPermission(session, "client:read");

  const [{ documents, summary }, structure, schedule, stakeholders] = await Promise.all([
    fetchProjectDocuments(session, projectId),
    canReadSchedule ? fetchProjectStructure(session, projectId) : Promise.resolve(null),
    canReadSchedule ? fetchProjectSchedule(session, projectId) : Promise.resolve(null),
    canReadClients ? fetchStakeholders(session, projectId) : Promise.resolve(null),
  ]);

  const options = linkedOptionsFor(structure, schedule, stakeholders);
  const now = new Date();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/projects/${projectId}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to project
        </Link>
        <Link href="/documents" className="text-sm font-medium text-brand-700 hover:underline">
          Portfolio document register →
        </Link>
      </div>

      <PageHeader
        eyebrow="Documents"
        title="Project document register"
        description={`The drawings, permits, certificates, and contracts held against ${project.name}, with their versions and approvals. A document is only visible to the client once it has been approved and shared.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Documents" value={summary.total} hint="In this register" />
        <StatCard
          label="Awaiting approval"
          value={summary.pendingApproval}
          hint="Filed, not yet decided"
        />
        <StatCard label="Shared" value={summary.sharedWithClient} hint="Visible to the client" />
        <StatCard label="Expired" value={summary.expired} hint="Lapsed on their expiry date" />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title="Documents held"
          description="Register a document, then upload its first version. A superseded or archived document is a historical record and can no longer be edited."
        />

        <Card className="p-0">
          {documents.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No documents have been registered for this project yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Document</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Approval</TableHeaderCell>
                  <TableHeaderCell>Versions</TableHeaderCell>
                  <TableHeaderCell>Expires</TableHeaderCell>
                  <TableHeaderCell>Shared</TableHeaderCell>
                  <TableHeaderCell>Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documents.map((document) => {
                  const editable = document.status === "DRAFT" || document.status === "ACTIVE";
                  const latest = document.versions[0] ?? null;
                  const expired = isDocumentExpired(document.expiresOn, now);
                  const chips = linkChips(document);
                  const showDetails = canUpload || canManage;

                  return (
                    <Fragment key={document.id}>
                      <TableRow>
                        <TableCell>
                          <p className="font-medium text-slate-800">{document.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {DOCUMENT_CATEGORY_LABELS[document.category]}
                            {latest
                              ? ` · v${latest.version} · ${latest.filename}`
                              : " · no file yet"}
                          </p>
                          {document.description ? (
                            <p className="mt-1 max-w-prose text-sm text-slate-500">
                              {document.description}
                            </p>
                          ) : null}
                          {chips.length > 0 ? (
                            <p className="mt-1 text-xs text-slate-400">{chips.join(" · ")}</p>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <DocumentStatusBadge status={document.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <DocumentApprovalStatusBadge status={document.approvalStatus} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {document.versions.length}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {document.expiresOn ? (
                            <span className={expired ? "font-medium text-rose-700" : undefined}>
                              {formatDate(document.expiresOn)}
                              {expired ? " (expired)" : ""}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {document.sharedWithClient ? "Yes" : "No"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-1">
                            {canManage &&
                            (document.sharedWithClient ||
                              document.approvalStatus === "APPROVED") ? (
                              <ShareDocumentButton
                                projectId={projectId}
                                documentId={document.id}
                                name={document.title}
                                shared={document.sharedWithClient}
                              />
                            ) : null}
                            {canManage ? (
                              <DeleteDocumentButton
                                projectId={projectId}
                                documentId={document.id}
                                name={document.title}
                              />
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>

                      {showDetails ? (
                        <TableRow className="bg-slate-50/70">
                          <TableCell colSpan={7}>
                            <div className="flex flex-col gap-5">
                              {document.versions.length > 0 ? (
                                <div className="flex flex-col gap-2">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Version history
                                  </p>
                                  <ul className="flex flex-col gap-2">
                                    {document.versions.map((version) => (
                                      <li
                                        key={version.id}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                                      >
                                        <span className="text-sm text-slate-700">
                                          <span className="font-medium">v{version.version}</span> ·{" "}
                                          {version.filename}
                                          {version.notes ? (
                                            <span className="text-slate-500">
                                              {" "}
                                              — {version.notes}
                                            </span>
                                          ) : null}
                                        </span>
                                        <DownloadVersionButton
                                          documentId={document.id}
                                          versionId={version.id}
                                          version={version.version}
                                          filename={version.filename}
                                        />
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ) : null}

                              {canUpload && editable ? (
                                <details>
                                  <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                    Upload a new version of {document.title}
                                  </summary>
                                  <div className="mt-3">
                                    <UploadVersionForm projectId={projectId} document={document} />
                                  </div>
                                </details>
                              ) : null}

                              {canUpload && editable ? (
                                <details>
                                  <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                    Edit {document.title}
                                  </summary>
                                  <div className="mt-3">
                                    <EditDocumentForm
                                      projectId={projectId}
                                      document={document}
                                      options={options}
                                    />
                                  </div>
                                </details>
                              ) : null}

                              {canManage && document.versions.length > 0 ? (
                                <details>
                                  <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                    Record an approval decision
                                  </summary>
                                  <div className="mt-3">
                                    <DocumentDecisionForm
                                      projectId={projectId}
                                      document={document}
                                    />
                                  </div>
                                </details>
                              ) : null}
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

        {canUpload ? <AddDocumentForm projectId={projectId} options={options} /> : null}
      </section>
    </div>
  );
}
