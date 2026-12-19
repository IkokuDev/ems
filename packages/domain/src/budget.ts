import { DomainRuleError } from "./errors";

/**
 * Financial rules: the vocabulary a project budget shares with the web
 * application, and the invariants a budget and its category lines must satisfy.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`. They
 * live here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const BUDGET_STATUSES = ["DRAFT", "APPROVED"] as const;
export type BudgetStatus = (typeof BUDGET_STATUSES)[number];

export const COST_CATEGORIES = [
  "LAND",
  "DESIGN",
  "CONSTRUCTION",
  "MATERIALS",
  "LABOUR",
  "EQUIPMENT",
  "PROFESSIONAL_FEES",
  "PERMITS",
  "MARKETING",
  "FINANCE",
  "CONTINGENCY",
  "OTHER",
] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];

/**
 * The largest amount the platform stores. Money columns are `Decimal(18, 2)`,
 * which allows sixteen digits before the decimal point; this cap sits well
 * inside that and stays exactly representable as a JavaScript number.
 */
export const MAX_BUDGET_AMOUNT = 999_999_999_999_999;

/**
 * A budget line's amount must be a positive, representable sum of money. Zero is
 * rejected: a line that allocates nothing carries no information and is better
 * removed than shown.
 */
export function assertBudgetLineAmount(amount: number): void {
  if (!Number.isFinite(amount)) {
    throw new DomainRuleError("A budget line amount must be a number.");
  }

  if (amount <= 0) {
    throw new DomainRuleError("A budget line amount must be greater than zero.");
  }

  if (amount > MAX_BUDGET_AMOUNT) {
    throw new DomainRuleError("A budget line amount is larger than the platform supports.");
  }
}

/**
 * Only a draft budget may be changed. Once approved the figures are frozen: a
 * revision is a new budget, so the approved commercial target is never quietly
 * rewritten underneath the people who agreed to it.
 */
export function assertBudgetEditable(status: BudgetStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError(
      "An approved budget is frozen. Create a new budget to record a revision.",
    );
  }
}

/** A budget can be approved only while it is still a draft. */
export function assertBudgetApprovable(status: BudgetStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("This budget has already been approved.");
  }
}

export interface BudgetLineAmount {
  amount: number;
}

export interface BudgetLineSummary {
  total: number;
  lineCount: number;
}

/**
 * The budget total is the sum of its category lines, rounded to the two decimal
 * places money is stored with, so a floating-point artefact can never leak into
 * a figure a user reads.
 */
export function summariseBudgetLines(lines: readonly BudgetLineAmount[]): BudgetLineSummary {
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return { total: roundMoney(total), lineCount: lines.length };
}

/** Rounds to the two decimal places money is stored with. */
export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
