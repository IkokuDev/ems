import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revisedBudget } from "@ems/domain";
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
import {
  decimalToNumber,
  fetchProject,
  fetchProjectBudget,
  fetchProjectVariations,
  isApiError,
} from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import { VARIATION_STATUS_LABELS, VARIATION_TYPE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddVariationForm,
  ApproveVariationButton,
  DeleteVariationButton,
  EditVariationForm,
  RejectVariationButton,
  SubmitVariationButton,
} from "../../../../_live/variation-forms";

export const metadata = {
  title: "Variations — Estate Developer–Client Platform",
};

/**
 * A project's variations (change orders): the scope changes that move its
 * commercial target, and where each one stands in its decision.
 *
 * Only an approved variation moves the revised contract figure, so the effect
 * on the budget is read from the decisions rather than assumed when a change is
 * raised. The presentation build has no real financial records, so this route
 * sends visitors back to the demo dashboard.
 */
export default function ProjectVariationsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveVariations params={params} />;
}

async function LiveVariations({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "finance:read")) {
    return <AccessNotice scope="project variations" />;
  }

  const [projectResult, variationResult, budgetResult] = await Promise.all([
    fetchProject(session, projectId).catch((error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        notFound();
      }
      throw error;
    }),
    fetchProjectVariations(session, projectId),
    fetchProjectBudget(session, projectId),
  ]);

  const { project } = projectResult;
  const { variations, summary } = variationResult;
  const currency = project.currency;
  const canManage = hasPermission(session, "finance:manage");

  const budgetTotal = budgetResult.summary?.total ?? 0;
  const revised = revisedBudget(budgetTotal, summary);
  const openCount = summary.draftCount + summary.submittedCount;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/projects/${projectId}/finance`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to financial position
        </Link>
        <Link
          href={`/projects/${projectId}/finance/payments`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          Payment plan →
        </Link>
      </div>

      <PageHeader
        eyebrow="Finance"
        title="Variations"
        description={`The scope changes raised against ${project.name} and the decision on each. Only approved variations move the contract value.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Approved additions"
          value={formatCurrencyFull(summary.approvedAdditions, currency)}
          hint={`${formatNumber(summary.approvedCount)} approved in total`}
        />
        <StatCard
          label="Approved omissions"
          value={formatCurrencyFull(summary.approvedOmissions, currency)}
          hint="Reductions to the contract"
        />
        <StatCard
          label="Net approved change"
          value={formatCurrencyFull(summary.netApproved, currency)}
          hint={`${formatNumber(openCount)} awaiting a decision`}
        />
        <StatCard
          label="Revised contract value"
          value={formatCurrencyFull(revised, currency)}
          hint="Budget plus approved variations"
        />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Change orders"
          title="Raised variations"
          description="A variation is drafted, submitted for a decision, then approved or rejected. Only an approved addition or omission changes the revised contract value."
        />

        <Card className="p-0">
          {variations.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No variations have been raised for this project yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Reference</TableHeaderCell>
                  <TableHeaderCell>Variation</TableHeaderCell>
                  <TableHeaderCell>Direction</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Decided</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {variations.map((variation) => {
                  const editable = variation.status === "DRAFT";
                  const decidable = variation.status === "SUBMITTED";

                  return (
                    <Fragment key={variation.id}>
                      <TableRow>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {variation.reference ?? "—"}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-slate-800">{variation.title}</p>
                          {variation.description ? (
                            <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-slate-500">
                              {variation.description}
                            </p>
                          ) : null}
                          {variation.reason ? (
                            <p className="mt-1 max-w-prose text-xs text-slate-500">
                              Reason: {variation.reason}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {VARIATION_TYPE_LABELS[variation.type]}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {formatCurrencyFull(decimalToNumber(variation.amount) ?? 0, currency)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {VARIATION_STATUS_LABELS[variation.status]}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {variation.decidedAt ? (
                            <>
                              {formatDate(variation.decidedAt)}
                              {variation.decidedBy ? (
                                <span className="block text-xs text-slate-500">
                                  {variation.decidedBy.name ?? variation.decidedBy.email}
                                </span>
                              ) : null}
                            </>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        {canManage ? (
                          <TableCell className="text-right">
                            <div className="flex flex-col items-end gap-1">
                              {editable ? (
                                <>
                                  <SubmitVariationButton
                                    projectId={projectId}
                                    variationId={variation.id}
                                    name={variation.title}
                                  />
                                  <DeleteVariationButton
                                    projectId={projectId}
                                    variationId={variation.id}
                                    name={variation.title}
                                  />
                                </>
                              ) : null}
                              {decidable ? (
                                <>
                                  <ApproveVariationButton
                                    projectId={projectId}
                                    variationId={variation.id}
                                    name={variation.title}
                                  />
                                  <RejectVariationButton
                                    projectId={projectId}
                                    variationId={variation.id}
                                    name={variation.title}
                                  />
                                </>
                              ) : null}
                              {!editable && !decidable ? (
                                <span className="text-xs text-slate-400">Decided</span>
                              ) : null}
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>

                      {canManage && editable ? (
                        <TableRow className="bg-slate-50/70">
                          <TableCell colSpan={7}>
                            <details>
                              <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                Edit {variation.title}
                              </summary>
                              <div className="mt-3">
                                <EditVariationForm projectId={projectId} variation={variation} />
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
          )}
        </Card>

        {canManage ? <AddVariationForm projectId={projectId} /> : null}
      </section>
    </div>
  );
}
