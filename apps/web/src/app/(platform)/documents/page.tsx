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
  cn,
} from "@ems/ui";
import { DOCUMENT_CATEGORIES, isDocumentCategory } from "@ems/domain";
import type { DocumentCategory } from "@ems/domain";
import { AccessNotice } from "@/components/access-notice";
import { DocumentApprovalStatusBadge, DocumentStatusBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { fetchDocuments } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { DOCUMENT_CATEGORY_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";

export const metadata = {
  title: "Documents — Estate Developer–Client Platform",
};

/**
 * The portfolio document register.
 *
 * Every live document across the organisation, scoped by the API to the
 * caller's tenant. A document belongs to a project; this screen gives the
 * portfolio view of what is held, what is awaiting a decision, and what has
 * been issued to clients. The presentation build renders no documents, so this
 * route sends visitors back to the demo dashboard.
 */
export default function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveDocuments searchParams={searchParams} />;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function LiveDocuments({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const session = await requireLiveSession();

  if (!hasPermission(session, "document:read")) {
    return <AccessNotice scope="documents" />;
  }

  const params = await searchParams;
  const raw = firstParam(params.category);
  const category: DocumentCategory | undefined = raw && isDocumentCategory(raw) ? raw : undefined;

  const { documents, summary } = await fetchDocuments(session, category ? { category } : {});

  const filters: { value: DocumentCategory | undefined; label: string }[] = [
    { value: undefined, label: "All categories" },
    ...DOCUMENT_CATEGORIES.map((value) => ({
      value,
      label: DOCUMENT_CATEGORY_LABELS[value],
    })),
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Documents"
        title="Document register"
        description="Every document held across the portfolio. A file lives in private storage; a document is issued to a client only once it has been approved and shared."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Documents" value={summary.total} hint="Across the portfolio" />
        <StatCard
          label="Awaiting approval"
          value={summary.pendingApproval}
          hint="Filed, not yet decided"
        />
        <StatCard label="Shared" value={summary.sharedWithClient} hint="Issued to clients" />
        <StatCard label="Expired" value={summary.expired} hint="Lapsed on their expiry date" />
      </section>

      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = filter.value === category;
          return (
            <Link
              key={filter.label}
              href={filter.value ? `/documents?category=${filter.value}` : "/documents"}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title={category ? `${DOCUMENT_CATEGORY_LABELS[category]} documents` : "All documents"}
          description="Documents are registered against a project. Open a project to register a document, upload a version, or record an approval."
        />

        <Card className="p-0">
          {documents.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No documents have been registered yet. Open a project to register the first one.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Document</TableHeaderCell>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Approval</TableHeaderCell>
                  <TableHeaderCell>Expires</TableHeaderCell>
                  <TableHeaderCell>Shared</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documents.map((document) => {
                  const latest = document.versions[0] ?? null;
                  return (
                    <TableRow key={document.id}>
                      <TableCell>
                        <Link
                          href={`/projects/${document.projectId}/documents`}
                          className="font-medium text-slate-900 hover:text-brand-700"
                        >
                          {document.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {latest ? `v${latest.version} · ${latest.filename}` : "No file yet"}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {document.project.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {DOCUMENT_CATEGORY_LABELS[document.category]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <DocumentStatusBadge status={document.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <DocumentApprovalStatusBadge status={document.approvalStatus} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {document.expiresOn ? formatDate(document.expiresOn) : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {document.sharedWithClient ? "Yes" : "No"}
                      </TableCell>
                    </TableRow>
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
