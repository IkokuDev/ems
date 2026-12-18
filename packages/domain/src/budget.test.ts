import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  MAX_BUDGET_AMOUNT,
  assertBudgetApprovable,
  assertBudgetEditable,
  assertBudgetLineAmount,
  roundMoney,
  summariseBudgetLines,
} from "./budget";

describe("assertBudgetLineAmount", () => {
  it("accepts a positive amount", () => {
    expect(() => assertBudgetLineAmount(1500)).not.toThrow();
    expect(() => assertBudgetLineAmount(0.01)).not.toThrow();
  });

  it("accepts the largest supported amount", () => {
    expect(() => assertBudgetLineAmount(MAX_BUDGET_AMOUNT)).not.toThrow();
  });

  it("rejects zero", () => {
    expect(() => assertBudgetLineAmount(0)).toThrow(DomainRuleError);
  });

  it("rejects a negative amount", () => {
    expect(() => assertBudgetLineAmount(-1)).toThrow(DomainRuleError);
  });

  it("rejects a non-finite amount", () => {
    expect(() => assertBudgetLineAmount(Number.POSITIVE_INFINITY)).toThrow(DomainRuleError);
    expect(() => assertBudgetLineAmount(Number.NaN)).toThrow(DomainRuleError);
  });

  it("rejects an amount beyond what the platform stores", () => {
    expect(() => assertBudgetLineAmount(MAX_BUDGET_AMOUNT + 1)).toThrow(DomainRuleError);
  });
});

describe("assertBudgetEditable", () => {
  it("allows a draft budget to change", () => {
    expect(() => assertBudgetEditable("DRAFT")).not.toThrow();
  });

  it("freezes an approved budget", () => {
    expect(() => assertBudgetEditable("APPROVED")).toThrow(DomainRuleError);
  });
});

describe("assertBudgetApprovable", () => {
  it("allows a draft budget to be approved", () => {
    expect(() => assertBudgetApprovable("DRAFT")).not.toThrow();
  });

  it("refuses to approve a budget twice", () => {
    expect(() => assertBudgetApprovable("APPROVED")).toThrow(DomainRuleError);
  });
});

describe("summariseBudgetLines", () => {
  it("totals an empty budget as zero", () => {
    expect(summariseBudgetLines([])).toEqual({ total: 0, lineCount: 0 });
  });

  it("sums the lines and counts them", () => {
    expect(
      summariseBudgetLines([{ amount: 1200000 }, { amount: 850000 }, { amount: 45000.5 }]),
    ).toEqual({ total: 2095000.5, lineCount: 3 });
  });

  it("rounds away floating-point drift in the total", () => {
    expect(summariseBudgetLines([{ amount: 0.1 }, { amount: 0.2 }]).total).toBe(0.3);
  });
});

describe("roundMoney", () => {
  it("rounds to the two decimal places money is stored with", () => {
    expect(roundMoney(10.444)).toBe(10.44);
    expect(roundMoney(10.446)).toBe(10.45);
    expect(roundMoney(2500)).toBe(2500);
  });

  it("removes floating-point drift from a sum", () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });
});
