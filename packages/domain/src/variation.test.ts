import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import { MAX_BUDGET_AMOUNT } from "./budget";
import {
  assertVariationAmount,
  assertVariationDecidable,
  assertVariationEditable,
  assertVariationSubmittable,
  revisedBudget,
  summariseVariations,
  type VariationAmount,
} from "./variation";

describe("assertVariationAmount", () => {
  it("accepts a positive amount", () => {
    expect(() => assertVariationAmount(1500)).not.toThrow();
    expect(() => assertVariationAmount(0.01)).not.toThrow();
  });

  it("accepts the largest supported amount", () => {
    expect(() => assertVariationAmount(MAX_BUDGET_AMOUNT)).not.toThrow();
  });

  it("rejects zero", () => {
    expect(() => assertVariationAmount(0)).toThrow(DomainRuleError);
  });

  it("rejects a negative amount", () => {
    expect(() => assertVariationAmount(-1)).toThrow(DomainRuleError);
  });

  it("rejects a non-finite amount", () => {
    expect(() => assertVariationAmount(Number.POSITIVE_INFINITY)).toThrow(DomainRuleError);
    expect(() => assertVariationAmount(Number.NaN)).toThrow(DomainRuleError);
  });

  it("rejects an amount beyond what the platform stores", () => {
    expect(() => assertVariationAmount(MAX_BUDGET_AMOUNT + 1)).toThrow(DomainRuleError);
  });
});

describe("variation status gates", () => {
  it("changes only a draft variation", () => {
    expect(() => assertVariationEditable("DRAFT")).not.toThrow();
    expect(() => assertVariationEditable("SUBMITTED")).toThrow(DomainRuleError);
    expect(() => assertVariationEditable("APPROVED")).toThrow(DomainRuleError);
    expect(() => assertVariationEditable("REJECTED")).toThrow(DomainRuleError);
  });

  it("submits only a draft", () => {
    expect(() => assertVariationSubmittable("DRAFT")).not.toThrow();
    expect(() => assertVariationSubmittable("SUBMITTED")).toThrow(DomainRuleError);
    expect(() => assertVariationSubmittable("APPROVED")).toThrow(DomainRuleError);
    expect(() => assertVariationSubmittable("REJECTED")).toThrow(DomainRuleError);
  });

  it("decides only a submitted variation", () => {
    expect(() => assertVariationDecidable("SUBMITTED")).not.toThrow();
    expect(() => assertVariationDecidable("DRAFT")).toThrow(DomainRuleError);
    expect(() => assertVariationDecidable("APPROVED")).toThrow(DomainRuleError);
    expect(() => assertVariationDecidable("REJECTED")).toThrow(DomainRuleError);
  });
});

function variation(
  type: VariationAmount["type"],
  amount: number,
  status: VariationAmount["status"],
): VariationAmount {
  return { type, amount, status };
}

describe("summariseVariations", () => {
  it("reports a project with no variations as changing nothing", () => {
    expect(summariseVariations([])).toEqual({
      approvedAdditions: 0,
      approvedOmissions: 0,
      netApproved: 0,
      draftCount: 0,
      submittedCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
      totalCount: 0,
    });
  });

  it("counts every variation by status but moves the contract only for approved ones", () => {
    const summary = summariseVariations([
      variation("ADDITION", 500000, "APPROVED"),
      variation("OMISSION", 120000, "APPROVED"),
      variation("ADDITION", 900000, "DRAFT"),
      variation("OMISSION", 300000, "SUBMITTED"),
      variation("ADDITION", 1000000, "REJECTED"),
    ]);

    expect(summary).toEqual({
      approvedAdditions: 500000,
      approvedOmissions: 120000,
      netApproved: 380000,
      draftCount: 1,
      submittedCount: 1,
      approvedCount: 2,
      rejectedCount: 1,
      totalCount: 5,
    });
  });

  it("reports a net reduction when omissions outweigh additions", () => {
    const summary = summariseVariations([
      variation("ADDITION", 50000, "APPROVED"),
      variation("OMISSION", 200000, "APPROVED"),
    ]);

    expect(summary.netApproved).toBe(-150000);
  });

  it("rounds the net change to the money the platform stores", () => {
    const summary = summariseVariations([
      variation("ADDITION", 0.1, "APPROVED"),
      variation("ADDITION", 0.2, "APPROVED"),
    ]);

    expect(summary.approvedAdditions).toBe(0.3);
    expect(summary.netApproved).toBe(0.3);
  });
});

describe("revisedBudget", () => {
  it("moves the budget by the net approved change", () => {
    const summary = summariseVariations([
      variation("ADDITION", 500000, "APPROVED"),
      variation("OMISSION", 120000, "APPROVED"),
    ]);

    expect(revisedBudget(10000000, summary)).toBe(10380000);
  });

  it("leaves the budget unchanged when nothing has been approved", () => {
    const summary = summariseVariations([variation("ADDITION", 900000, "DRAFT")]);
    expect(revisedBudget(10000000, summary)).toBe(10000000);
  });
});
