import { describe, expect, it } from "vitest";
import { roundMoney } from "./budget";
import { summarisePortfolioFinancials, summariseProjectPosition } from "./portfolio";

describe("summariseProjectPosition", () => {
  it("reports nothing spent when there are no costs or variations", () => {
    expect(
      summariseProjectPosition({
        projectId: "p1",
        budgetTotal: 1000000,
        costs: [],
        variations: [],
      }),
    ).toEqual({
      projectId: "p1",
      budgetTotal: 1000000,
      netApprovedVariations: 0,
      revisedBudget: 1000000,
      committed: 0,
      actual: 0,
      totalCost: 0,
      remaining: 1000000,
      costEntryCount: 0,
      variationCount: 0,
    });
  });

  it("moves the contract by the net approved variations", () => {
    const position = summariseProjectPosition({
      projectId: "p1",
      budgetTotal: 1000000,
      costs: [],
      variations: [
        { type: "ADDITION", status: "APPROVED", amount: 200000 },
        { type: "OMISSION", status: "APPROVED", amount: 50000 },
      ],
    });

    expect(position.netApprovedVariations).toBe(150000);
    expect(position.revisedBudget).toBe(1150000);
    expect(position.remaining).toBe(1150000);
  });

  it("ignores variations that have not been approved", () => {
    const position = summariseProjectPosition({
      projectId: "p1",
      budgetTotal: 1000000,
      costs: [],
      variations: [
        { type: "ADDITION", status: "DRAFT", amount: 900000 },
        { type: "ADDITION", status: "SUBMITTED", amount: 900000 },
        { type: "ADDITION", status: "REJECTED", amount: 900000 },
      ],
    });

    expect(position.netApprovedVariations).toBe(0);
    expect(position.revisedBudget).toBe(1000000);
    expect(position.variationCount).toBe(3);
  });

  it("splits committed and actual costs and leaves the remainder", () => {
    const position = summariseProjectPosition({
      projectId: "p1",
      budgetTotal: 1000000,
      costs: [
        { type: "COMMITTED", amount: 250000 },
        { type: "ACTUAL", amount: 100000 },
        { type: "ACTUAL", amount: 50000 },
      ],
      variations: [],
    });

    expect(position.committed).toBe(250000);
    expect(position.actual).toBe(150000);
    expect(position.totalCost).toBe(400000);
    expect(position.remaining).toBe(600000);
    expect(position.costEntryCount).toBe(3);
  });

  it("surfaces an overspend against the revised budget as a negative remainder", () => {
    const position = summariseProjectPosition({
      projectId: "p1",
      budgetTotal: 100000,
      costs: [{ type: "ACTUAL", amount: 250000 }],
      variations: [],
    });

    expect(position.remaining).toBe(-150000);
  });

  it("rounds away floating-point drift in every figure", () => {
    const position = summariseProjectPosition({
      projectId: "p1",
      budgetTotal: 0.3,
      costs: [
        { type: "COMMITTED", amount: 0.1 },
        { type: "ACTUAL", amount: 0.2 },
      ],
      variations: [],
    });

    expect(position.totalCost).toBe(0.3);
    expect(position.remaining).toBe(0);
  });
});

describe("summarisePortfolioFinancials", () => {
  it("reports an empty portfolio as all zeros", () => {
    expect(summarisePortfolioFinancials([])).toEqual({
      positions: [],
      totals: {
        projectCount: 0,
        budgetTotal: 0,
        netApprovedVariations: 0,
        revisedBudget: 0,
        committed: 0,
        actual: 0,
        totalCost: 0,
        remaining: 0,
      },
    });
  });

  it("sums each column across the portfolio", () => {
    const summary = summarisePortfolioFinancials([
      {
        projectId: "p1",
        budgetTotal: 1000000,
        costs: [{ type: "ACTUAL", amount: 400000 }],
        variations: [{ type: "ADDITION", status: "APPROVED", amount: 100000 }],
      },
      {
        projectId: "p2",
        budgetTotal: 500000,
        costs: [{ type: "COMMITTED", amount: 600000 }],
        variations: [],
      },
    ]);

    expect(summary.totals).toEqual({
      projectCount: 2,
      budgetTotal: 1500000,
      netApprovedVariations: 100000,
      revisedBudget: 1600000,
      committed: 600000,
      actual: 400000,
      totalCost: 1000000,
      remaining: 600000,
    });
  });

  it("keeps the column totals equal to the sum of the rows", () => {
    const summary = summarisePortfolioFinancials([
      {
        projectId: "p1",
        budgetTotal: 750000.55,
        costs: [{ type: "ACTUAL", amount: 123456.78 }],
        variations: [{ type: "OMISSION", status: "APPROVED", amount: 50000.05 }],
      },
      {
        projectId: "p2",
        budgetTotal: 250000.25,
        costs: [{ type: "COMMITTED", amount: 99999.99 }],
        variations: [],
      },
    ]);

    const rows = summary.positions.reduce((total, position) => total + position.remaining, 0);
    expect(summary.totals.remaining).toBe(roundMoney(rows));
  });
});
