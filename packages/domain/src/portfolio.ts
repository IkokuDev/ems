import { roundMoney } from "./budget";
import { summariseFinancials } from "./cost";
import type { CostEntryAmount } from "./cost";
import { revisedBudget, summariseVariations } from "./variation";
import type { VariationAmount } from "./variation";

/**
 * Portfolio rules: the commercial position of every project in an organisation
 * rolled into one view.
 *
 * A single project's position composes the budget, variation, and cost
 * summaries that are already defined: the budget is moved by the approved
 * variations to give the revised contract, and the committed and actual costs
 * are measured against it. The portfolio totals are the column sums of those
 * positions, so the row and column figures can never drift apart.
 */

export interface PortfolioProjectInput {
  projectId: string;
  budgetTotal: number;
  costs: readonly CostEntryAmount[];
  variations: readonly VariationAmount[];
}

export interface PortfolioProjectPosition {
  projectId: string;
  budgetTotal: number;
  netApprovedVariations: number;
  revisedBudget: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
  costEntryCount: number;
  variationCount: number;
}

export interface PortfolioTotals {
  projectCount: number;
  budgetTotal: number;
  netApprovedVariations: number;
  revisedBudget: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
}

export interface PortfolioFinancialSummary {
  positions: PortfolioProjectPosition[];
  totals: PortfolioTotals;
}

/**
 * The revised contract is the budget moved by the net approved variations, and
 * the change counts every variation raised against the project.
 */
export function summariseProjectPosition(input: PortfolioProjectInput): PortfolioProjectPosition {
  const variations = summariseVariations(input.variations);
  const revised = revisedBudget(input.budgetTotal, variations);
  const financials = summariseFinancials(revised, input.costs);

  return {
    projectId: input.projectId,
    budgetTotal: roundMoney(input.budgetTotal),
    netApprovedVariations: variations.netApproved,
    revisedBudget: revised,
    committed: financials.committed,
    actual: financials.actual,
    totalCost: financials.totalCost,
    remaining: financials.remaining,
    costEntryCount: financials.entryCount,
    variationCount: variations.totalCount,
  };
}

/**
 * The position of every project in an organisation, together with the totals
 * for each column. Every figure is rounded to the two decimal places money is
 * stored with, so a floating-point artefact can never leak into a number a
 * user reads.
 */
export function summarisePortfolioFinancials(
  projects: readonly PortfolioProjectInput[],
): PortfolioFinancialSummary {
  const positions = projects.map(summariseProjectPosition);

  const sum = (pick: (position: PortfolioProjectPosition) => number): number =>
    roundMoney(positions.reduce((total, position) => total + pick(position), 0));

  const totals: PortfolioTotals = {
    projectCount: positions.length,
    budgetTotal: sum((position) => position.budgetTotal),
    netApprovedVariations: sum((position) => position.netApprovedVariations),
    revisedBudget: sum((position) => position.revisedBudget),
    committed: sum((position) => position.committed),
    actual: sum((position) => position.actual),
    totalCost: sum((position) => position.totalCost),
    remaining: sum((position) => position.remaining),
  };

  return { positions, totals };
}
