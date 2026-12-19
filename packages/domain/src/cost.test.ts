import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import { MAX_BUDGET_AMOUNT } from "./budget";
import { assertCostEntryAmount, summariseFinancials } from "./cost";

describe("assertCostEntryAmount", () => {
  it("accepts a positive amount", () => {
    expect(() => assertCostEntryAmount(1500)).not.toThrow();
    expect(() => assertCostEntryAmount(0.01)).not.toThrow();
  });

  it("accepts the largest supported amount", () => {
    expect(() => assertCostEntryAmount(MAX_BUDGET_AMOUNT)).not.toThrow();
  });

  it("rejects zero", () => {
    expect(() => assertCostEntryAmount(0)).toThrow(DomainRuleError);
  });

  it("rejects a negative amount", () => {
    expect(() => assertCostEntryAmount(-1)).toThrow(DomainRuleError);
  });

  it("rejects a non-finite amount", () => {
    expect(() => assertCostEntryAmount(Number.POSITIVE_INFINITY)).toThrow(DomainRuleError);
    expect(() => assertCostEntryAmount(Number.NaN)).toThrow(DomainRuleError);
  });

  it("rejects an amount beyond what the platform stores", () => {
    expect(() => assertCostEntryAmount(MAX_BUDGET_AMOUNT + 1)).toThrow(DomainRuleError);
  });
});

describe("summariseFinancials", () => {
  it("reports an empty project as spending nothing", () => {
    expect(summariseFinancials(1000000, [])).toEqual({
      budgetTotal: 1000000,
      committed: 0,
      actual: 0,
      totalCost: 0,
      remaining: 1000000,
      entryCount: 0,
    });
  });

  it("splits committed and actual costs and leaves the remainder", () => {
    const summary = summariseFinancials(1000000, [
      { type: "COMMITTED", amount: 250000 },
      { type: "ACTUAL", amount: 100000 },
      { type: "ACTUAL", amount: 50000 },
    ]);

    expect(summary).toEqual({
      budgetTotal: 1000000,
      committed: 250000,
      actual: 150000,
      totalCost: 400000,
      remaining: 600000,
      entryCount: 3,
    });
  });

  it("surfaces an overspend as a negative remainder", () => {
    const summary = summariseFinancials(100, [{ type: "ACTUAL", amount: 250 }]);

    expect(summary.totalCost).toBe(250);
    expect(summary.remaining).toBe(-150);
  });

  it("rounds away floating-point drift in every figure", () => {
    const summary = summariseFinancials(0.3, [
      { type: "COMMITTED", amount: 0.1 },
      { type: "ACTUAL", amount: 0.2 },
    ]);

    expect(summary.totalCost).toBe(0.3);
    expect(summary.remaining).toBe(0);
  });
});
