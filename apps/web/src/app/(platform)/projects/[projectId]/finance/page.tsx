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
import { decimalToNumber, fetchProject, fetchProjectBudget, isApiError } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDateTime, formatNumber } from "@/lib/format";
import { BUDGET_STATUS_LABELS, COST_CATEGORY_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddBudgetLineForm,
  ApproveBudgetButton,
  CreateBudgetForm,
  DeleteBudgetButton,
  DeleteBudgetLineButton,
  EditBudgetForm,
  EditBudgetLineForm,
} from "../../../_live/budget-forms";

export const metadata = {
  title: "Finance — Estate Developer–Client Platform",
};

/**
 * A project's budget: the approved commercial target and the category lines it
 * is built from. The presentation build has no real financial records, so this
 * route sends visitors back to the demo dashboard.
 */
export default function ProjectFinancePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveFinance params={params} />;
}

async function LiveFinance({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "finance:read")) {
    return <AccessNotice scope="project finances" />;
  }

  const [projectResult, budgetResult] = await Promise.all([
    fetchProject(session, projectId).catch((error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        notFound();
      }
      throw error;
    }),
    fetchProjectBudget(session, projectId),
  ]);

  const { project } = projectResult;
  const { budget, summary } = budgetResult;

  const canManage = hasPermission(session, "finance:manage");
  const isDraft = budget?.status === "DRAFT";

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
        eyebrow="Finance"
        title="Project budget"
        description={`The commercial target for ${project.name}, built from category lines. Only a draft can be changed; once approved the figures are frozen.`}
      />

      {budget === null ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="No budget yet"
            title="Record the project budget"
            description="A project has one live budget at a time. Create it, add category lines, then approve it when the figures are agreed."
          />
          {canManage ? (
            <Card>
              <CreateBudgetForm projectId={projectId} currency={project.currency} />
            </Card>
          ) : (
            <Card className="text-sm text-slate-500">
              No budget has been recorded for this project yet.
            </Card>
          )}
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Budget total"
              value={formatCurrencyFull(summary?.total ?? 0, budget.currency)}
              hint={`${formatNumber(summary?.lineCount ?? 0)} lines`}
            />
            <StatCard
              label="Status"
              value={BUDGET_STATUS_LABELS[budget.status]}
              hint={isDraft ? "Editable" : "Frozen"}
            />
            <StatCard
              label="Approved by"
              value={budget.approvedBy ? (budget.approvedBy.name ?? budget.approvedBy.email) : "—"}
              hint={budget.approvedAt ? formatDateTime(budget.approvedAt) : "Not yet approved"}
            />
            <StatCard
              label="Project budget"
              value={
                project.budgetAmount === null
                  ? "—"
                  : formatCurrencyFull(decimalToNumber(project.budgetAmount) ?? 0, project.currency)
              }
              hint="Recorded on the project"
            />
          </section>

          <section className="flex flex-col gap-4">
            <SectionHeading
              eyebrow="Budget"
              title={budget.name}
              description={
                isDraft
                  ? "This budget is a draft and can still be edited or approved."
                  : "This budget has been approved and is frozen. Delete it to record a revision."
              }
            />

            {canManage && isDraft ? (
              <Card>
                <EditBudgetForm projectId={projectId} budget={budget} />
              </Card>
            ) : budget.notes ? (
              <Card className="text-sm text-slate-600">{budget.notes}</Card>
            ) : null}

            {canManage ? (
              <div className="flex flex-wrap items-start gap-6">
                {isDraft ? <ApproveBudgetButton projectId={projectId} budgetId={budget.id} /> : null}
                <DeleteBudgetButton projectId={projectId} budgetId={budget.id} />
              </div>
            ) : null}
          </section>

          <section className="flex flex-col gap-4">
            <SectionHeading
              eyebrow="Lines"
              title="Category lines"
              description="Each line allocates an amount to a cost category. The budget total is the sum of these lines."
            />

            <Card className="p-0">
              {budget.lines.length === 0 ? (
                <p className="px-5 py-6 text-sm text-slate-500">
                  This budget has no lines yet.
                </p>
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Category</TableHeaderCell>
                      <TableHeaderCell>Line</TableHeaderCell>
                      <TableHeaderCell>Amount</TableHeaderCell>
                      {canManage && isDraft ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {budget.lines.map((line) => (
                      <Fragment key={line.id}>
                        <TableRow>
                          <TableCell className="whitespace-nowrap text-sm text-slate-600">
                            {COST_CATEGORY_LABELS[line.category]}
                          </TableCell>
                          <TableCell>
                            <p className="font-medium text-slate-800">{line.name}</p>
                            {line.description ? (
                              <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-slate-500">
                                {line.description}
                              </p>
                            ) : null}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-slate-600">
                            {formatCurrencyFull(
                              decimalToNumber(line.amount) ?? 0,
                              budget.currency,
                            )}
                          </TableCell>
                          {canManage && isDraft ? (
                            <TableCell className="text-right">
                              <DeleteBudgetLineButton
                                projectId={projectId}
                                budgetLineId={line.id}
                                name={line.name}
                              />
                            </TableCell>
                          ) : null}
                        </TableRow>

                        {canManage && isDraft ? (
                          <TableRow className="bg-slate-50/70">
                            <TableCell colSpan={4}>
                              <details>
                                <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                  Edit {line.name}
                                </summary>
                                <div className="mt-3">
                                  <EditBudgetLineForm projectId={projectId} line={line} />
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

            {canManage && isDraft ? (
              <AddBudgetLineForm projectId={projectId} budgetId={budget.id} />
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
