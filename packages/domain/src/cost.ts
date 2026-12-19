import { DomainRuleError } from "./errors";
import { MAX_BUDGET_AMOUNT, roundMoney } from "./budget";

/**
 * Cost rules: the vocabulary a project's committed and actual costs share with
 * the web application, and the arithmetic behind a project's financial
 * position.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`. They
 * live here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const COST_ENTRY_TYPES = ["COMMITTED", "ACTUAL"] as const;
export type CostEntryType = (typeof COST_ENTRY_TYPES)[number];

/**
 * A cost entry's amount must be a positive, representable sum of money. Zero is
 * rejected: an entry that records nothing carries no information and is better
 * removed than shown.
 */
export function assertCostEntryAmount(amount: number): void {
  if (!Number.isFinite(amount)) {
    throw new DomainRuleError("A cost amount must be a number.");
  }

  if (amount <= 0) {
    throw new DomainRuleError("A cost amount must be greater than zero.");
  }

  if (amount > MAX_BUDGET_AMOUNT) {
    throw new DomainRuleError("A cost amount is larger than the platform supports.");
  }
}

export interface CostEntryAmount {
  type: CostEntryType;
  amount: number;
}

export interface FinancialSummary {
  budgetTotal: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
  entryCount: number;
}

/**
 * A project's financial position: what the budget allows, what has been
 * committed and spent against it, and what is left.
 *
 * Committed and actual costs are separate, additive buckets — a commitment is
 * an outstanding obligation, an actual cost is settled spend — so together they
 * are the project's total cost exposure. `remaining` may go negative, which is
 * exactly the overspend worth surfacing rather than hiding.
 *
 * Every figure is rounded to the two decimal places money is stored with, so a
 * floating-point artefact can never leak into a number a user reads.
 */
export function summariseFinancials(
  budgetTotal: number,
  entries: readonly CostEntryAmount[],
): FinancialSummary {
  let committed = 0;
  let actual = 0;

  for (const entry of entries) {
    if (entry.type === "COMMITTED") {
      committed += entry.amount;
    } else {
      actual += entry.amount;
    }
  }

  const totalCost = roundMoney(committed + actual);

  return {
    budgetTotal: roundMoney(budgetTotal),
    committed: roundMoney(committed),
    actual: roundMoney(actual),
    totalCost,
    remaining: roundMoney(budgetTotal - totalCost),
    entryCount: entries.length,
  };
}
