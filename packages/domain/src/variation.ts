import { DomainRuleError } from "./errors";
import { MAX_BUDGET_AMOUNT, roundMoney } from "./budget";

/**
 * Variations (change orders): the vocabulary a project's commercial changes
 * share with the web application, and the invariants they must satisfy.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`. They
 * live here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const VARIATION_TYPES = ["ADDITION", "OMISSION"] as const;
export type VariationType = (typeof VARIATION_TYPES)[number];

export const VARIATION_STATUSES = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"] as const;
export type VariationStatus = (typeof VARIATION_STATUSES)[number];

/**
 * A variation's amount is a positive magnitude — the type gives it its
 * direction. Zero is rejected: a change that moves the contract by nothing is
 * better removed than shown.
 */
export function assertVariationAmount(amount: number): void {
  if (!Number.isFinite(amount)) {
    throw new DomainRuleError("A variation amount must be a number.");
  }

  if (amount <= 0) {
    throw new DomainRuleError("A variation amount must be greater than zero.");
  }

  if (amount > MAX_BUDGET_AMOUNT) {
    throw new DomainRuleError("A variation amount is larger than the platform supports.");
  }
}

/**
 * A variation may be changed only while it is a draft. Once it has been
 * submitted for a decision its content is fixed, so a change order is never
 * quietly rewritten underneath the people asked to decide it. A decided
 * variation is frozen for the same reason; a further change is a new variation.
 */
export function assertVariationEditable(status: VariationStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError(
      "A variation can be changed only while it is a draft. Raise a new variation to record a further change.",
    );
  }
}

/** A variation can be submitted for a decision only while it is still a draft. */
export function assertVariationSubmittable(status: VariationStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft variation can be submitted for a decision.");
  }
}

/** A decision can be recorded only against a variation that has been submitted. */
export function assertVariationDecidable(status: VariationStatus): void {
  if (status !== "SUBMITTED") {
    throw new DomainRuleError("Only a submitted variation can be approved or rejected.");
  }
}

export interface VariationAmount {
  type: VariationType;
  amount: number;
  status: VariationStatus;
}

export interface VariationSummary {
  approvedAdditions: number;
  approvedOmissions: number;
  netApproved: number;
  draftCount: number;
  submittedCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalCount: number;
}

/**
 * The commercial effect of a project's variations. Only approved variations move
 * the contract: additions raise it, omissions lower it, and the net change is
 * their difference. Drafts, submitted, and rejected variations are counted but
 * change nothing. Every figure is rounded to the two decimal places money is
 * stored with, so a floating-point artefact can never leak into a number a user
 * reads.
 */
export function summariseVariations(variations: readonly VariationAmount[]): VariationSummary {
  let approvedAdditions = 0;
  let approvedOmissions = 0;
  let draftCount = 0;
  let submittedCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;

  for (const variation of variations) {
    switch (variation.status) {
      case "DRAFT":
        draftCount += 1;
        break;
      case "SUBMITTED":
        submittedCount += 1;
        break;
      case "APPROVED":
        approvedCount += 1;
        if (variation.type === "ADDITION") {
          approvedAdditions += variation.amount;
        } else {
          approvedOmissions += variation.amount;
        }
        break;
      case "REJECTED":
        rejectedCount += 1;
        break;
    }
  }

  approvedAdditions = roundMoney(approvedAdditions);
  approvedOmissions = roundMoney(approvedOmissions);

  return {
    approvedAdditions,
    approvedOmissions,
    netApproved: roundMoney(approvedAdditions - approvedOmissions),
    draftCount,
    submittedCount,
    approvedCount,
    rejectedCount,
    totalCount: variations.length,
  };
}

/** A project's revised contract figure: the budget moved by the approved variations. */
export function revisedBudget(baseBudget: number, summary: VariationSummary): number {
  return roundMoney(baseBudget + summary.netApproved);
}
