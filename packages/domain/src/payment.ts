import { DomainRuleError } from "./errors";
import { MAX_BUDGET_AMOUNT, roundMoney } from "./budget";

/**
 * Payment rules: the vocabulary a project's payment plan shares with the web
 * application, and the arithmetic behind how much has been received against
 * what was scheduled.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`. They
 * live here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const PAYMENT_METHODS = ["BANK_TRANSFER", "CARD", "CASH", "CHEQUE", "OTHER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/**
 * A payment's amount must be a positive, representable sum of money. Zero is
 * rejected: a receipt for nothing carries no information and is better removed
 * than shown.
 */
export function assertPaymentAmount(amount: number): void {
  if (!Number.isFinite(amount)) {
    throw new DomainRuleError("A payment amount must be a number.");
  }

  if (amount <= 0) {
    throw new DomainRuleError("A payment amount must be greater than zero.");
  }

  if (amount > MAX_BUDGET_AMOUNT) {
    throw new DomainRuleError("A payment amount is larger than the platform supports.");
  }
}

/** How settled a scheduled instalment is, derived from the payments against it. */
export const PAYMENT_STATES = ["PAID", "PART_PAID", "OUTSTANDING"] as const;
export type PaymentState = (typeof PAYMENT_STATES)[number];

export interface PaymentMilestoneAmount {
  id: string;
  amount: number;
}

export interface PaymentAmount {
  paymentMilestoneId: string | null;
  amount: number;
}

export interface PaymentMilestonePosition {
  paymentMilestoneId: string;
  scheduled: number;
  received: number;
  outstanding: number;
  state: PaymentState;
}

export interface PaymentPlanSummary {
  scheduledTotal: number;
  received: number;
  outstanding: number;
  milestoneCount: number;
  paymentCount: number;
  milestones: PaymentMilestonePosition[];
}

/**
 * A project's payment plan: what the schedule expects to be received and what
 * has actually arrived, instalment by instalment.
 *
 * `received` counts every payment recorded against the project, whether or not
 * it is attributed to an instalment, so a lump sum not tied to the plan still
 * reduces what is outstanding. Each instalment's own position counts only the
 * payments attributed to it. Every figure is rounded to the two decimal places
 * money is stored with, so a floating-point artefact can never leak into a
 * number a user reads.
 */
export function summarisePaymentPlan(
  milestones: readonly PaymentMilestoneAmount[],
  payments: readonly PaymentAmount[],
): PaymentPlanSummary {
  const receivedByMilestone = new Map<string, number>();
  let received = 0;

  for (const payment of payments) {
    received += payment.amount;
    if (payment.paymentMilestoneId) {
      receivedByMilestone.set(
        payment.paymentMilestoneId,
        (receivedByMilestone.get(payment.paymentMilestoneId) ?? 0) + payment.amount,
      );
    }
  }

  const positions = milestones.map((milestone): PaymentMilestonePosition => {
    const scheduled = roundMoney(milestone.amount);
    const paid = roundMoney(receivedByMilestone.get(milestone.id) ?? 0);

    return {
      paymentMilestoneId: milestone.id,
      scheduled,
      received: paid,
      outstanding: roundMoney(scheduled - paid),
      state: paid >= scheduled ? "PAID" : paid > 0 ? "PART_PAID" : "OUTSTANDING",
    };
  });

  const scheduledTotal = roundMoney(milestones.reduce((sum, item) => sum + item.amount, 0));

  return {
    scheduledTotal,
    received: roundMoney(received),
    outstanding: roundMoney(scheduledTotal - received),
    milestoneCount: milestones.length,
    paymentCount: payments.length,
    milestones: positions,
  };
}
