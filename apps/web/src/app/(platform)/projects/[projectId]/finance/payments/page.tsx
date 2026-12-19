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
import { decimalToNumber, fetchProject, fetchProjectPaymentPlan, isApiError } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddPaymentMilestoneForm,
  DeletePaymentButton,
  DeletePaymentMilestoneButton,
  EditPaymentForm,
  EditPaymentMilestoneForm,
  RecordPaymentForm,
} from "../../../../_live/payment-forms";

export const metadata = {
  title: "Payments — Estate Developer–Client Platform",
};

/**
 * A project's payment plan: the instalments the developer expects to collect and
 * the payments that have actually been received.
 *
 * A milestone's settled state is derived from the receipts against it rather
 * than stored, so the schedule and the money can never disagree. The
 * presentation build has no real financial records, so this route sends
 * visitors back to the demo dashboard.
 */
export default function ProjectPaymentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LivePayments params={params} />;
}

async function LivePayments({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "finance:read")) {
    return <AccessNotice scope="project payments" />;
  }

  const [projectResult, planResult] = await Promise.all([
    fetchProject(session, projectId).catch((error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        notFound();
      }
      throw error;
    }),
    fetchProjectPaymentPlan(session, projectId),
  ]);

  const { project } = projectResult;
  const { paymentMilestones, payments, summary } = planResult;
  const currency = project.currency;
  const canManage = hasPermission(session, "finance:manage");

  const positions = new Map(
    summary.milestones.map((position) => [position.paymentMilestoneId, position]),
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/projects/${projectId}/finance`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to financial position
        </Link>
      </div>

      <PageHeader
        eyebrow="Finance"
        title="Payment plan"
        description={`The instalments scheduled for ${project.name} and the payments received against them. An instalment is settled once the receipts attributed to it cover its amount.`}
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Scheduled"
          value={formatCurrencyFull(summary.scheduledTotal, currency)}
          hint={`${formatNumber(summary.milestoneCount)} instalments`}
        />
        <StatCard
          label="Received"
          value={formatCurrencyFull(summary.received, currency)}
          hint={`${formatNumber(summary.paymentCount)} payments`}
        />
        <StatCard
          label="Outstanding"
          value={formatCurrencyFull(summary.outstanding, currency)}
          hint="Scheduled less received"
        />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Plan"
          title="Payment milestones"
          description="Each milestone is an amount due at a point in the schedule. Received and outstanding are counted from the payments attributed to it."
        />

        <Card className="p-0">
          {paymentMilestones.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No payment milestones have been scheduled for this project yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Milestone</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Scheduled</TableHeaderCell>
                  <TableHeaderCell>Received</TableHeaderCell>
                  <TableHeaderCell>Outstanding</TableHeaderCell>
                  <TableHeaderCell>State</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {paymentMilestones.map((milestone) => {
                  const position = positions.get(milestone.id);

                  return (
                    <Fragment key={milestone.id}>
                      <TableRow>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {milestone.sequence}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-slate-800">{milestone.name}</p>
                          {milestone.description ? (
                            <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-slate-500">
                              {milestone.description}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {milestone.dueDate ? formatDate(milestone.dueDate) : "—"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {formatCurrencyFull(
                            position?.scheduled ?? decimalToNumber(milestone.amount) ?? 0,
                            currency,
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {formatCurrencyFull(position?.received ?? 0, currency)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {formatCurrencyFull(
                            position?.outstanding ?? decimalToNumber(milestone.amount) ?? 0,
                            currency,
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {position ? PAYMENT_STATE_LABELS[position.state] : "—"}
                        </TableCell>
                        {canManage ? (
                          <TableCell className="text-right">
                            <DeletePaymentMilestoneButton
                              projectId={projectId}
                              paymentMilestoneId={milestone.id}
                              name={milestone.name}
                            />
                          </TableCell>
                        ) : null}
                      </TableRow>

                      {canManage ? (
                        <TableRow className="bg-slate-50/70">
                          <TableCell colSpan={8}>
                            <details>
                              <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                Edit {milestone.name}
                              </summary>
                              <div className="mt-3">
                                <EditPaymentMilestoneForm
                                  projectId={projectId}
                                  milestone={milestone}
                                />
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

        {canManage ? <AddPaymentMilestoneForm projectId={projectId} /> : null}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Receipts"
          title="Payments received"
          description="Money received against the project. A payment may be attributed to one instalment or left as an unattributed sum, which still reduces the amount outstanding."
        />

        <Card className="p-0">
          {payments.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No payments have been recorded for this project yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Received</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Method</TableHeaderCell>
                  <TableHeaderCell>Against</TableHeaderCell>
                  <TableHeaderCell>Recorded by</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {payments.map((payment) => (
                  <Fragment key={payment.id}>
                    <TableRow>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatDate(payment.receivedOn)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatCurrencyFull(decimalToNumber(payment.amount) ?? 0, currency)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {PAYMENT_METHOD_LABELS[payment.method]}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-slate-700">
                          {payment.paymentMilestone
                            ? payment.paymentMilestone.name
                            : "Not attributed"}
                        </p>
                        {payment.reference ? (
                          <p className="mt-1 text-xs text-slate-500">Ref {payment.reference}</p>
                        ) : null}
                        {payment.notes ? (
                          <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-slate-500">
                            {payment.notes}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {payment.recordedBy
                          ? (payment.recordedBy.name ?? payment.recordedBy.email)
                          : "—"}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right">
                          <DeletePaymentButton
                            projectId={projectId}
                            paymentId={payment.id}
                            label={formatCurrencyFull(
                              decimalToNumber(payment.amount) ?? 0,
                              currency,
                            )}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit payment
                            </summary>
                            <div className="mt-3">
                              <EditPaymentForm
                                projectId={projectId}
                                payment={payment}
                                milestones={paymentMilestones}
                              />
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

        {canManage ? (
          <RecordPaymentForm projectId={projectId} milestones={paymentMilestones} />
        ) : null}
      </section>
    </div>
  );
}
