import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import { MAX_BUDGET_AMOUNT } from "./budget";
import { assertPaymentAmount, summarisePaymentPlan } from "./payment";

describe("assertPaymentAmount", () => {
  it("accepts a positive amount", () => {
    expect(() => assertPaymentAmount(250000)).not.toThrow();
    expect(() => assertPaymentAmount(0.01)).not.toThrow();
  });

  it("accepts the largest supported amount", () => {
    expect(() => assertPaymentAmount(MAX_BUDGET_AMOUNT)).not.toThrow();
  });

  it("rejects zero", () => {
    expect(() => assertPaymentAmount(0)).toThrow(DomainRuleError);
  });

  it("rejects a negative amount", () => {
    expect(() => assertPaymentAmount(-1)).toThrow(DomainRuleError);
  });

  it("rejects a non-finite amount", () => {
    expect(() => assertPaymentAmount(Number.POSITIVE_INFINITY)).toThrow(DomainRuleError);
    expect(() => assertPaymentAmount(Number.NaN)).toThrow(DomainRuleError);
  });

  it("rejects an amount beyond what the platform stores", () => {
    expect(() => assertPaymentAmount(MAX_BUDGET_AMOUNT + 1)).toThrow(DomainRuleError);
  });
});

describe("summarisePaymentPlan", () => {
  it("reports a project with a plan but no receipts as fully outstanding", () => {
    const summary = summarisePaymentPlan(
      [
        { id: "a", amount: 300000 },
        { id: "b", amount: 700000 },
      ],
      [],
    );

    expect(summary).toEqual({
      scheduledTotal: 1000000,
      received: 0,
      outstanding: 1000000,
      milestoneCount: 2,
      paymentCount: 0,
      milestones: [
        {
          paymentMilestoneId: "a",
          scheduled: 300000,
          received: 0,
          outstanding: 300000,
          state: "OUTSTANDING",
        },
        {
          paymentMilestoneId: "b",
          scheduled: 700000,
          received: 0,
          outstanding: 700000,
          state: "OUTSTANDING",
        },
      ],
    });
  });

  it("settles an instalment once its payments reach the scheduled amount", () => {
    const summary = summarisePaymentPlan(
      [
        { id: "a", amount: 300000 },
        { id: "b", amount: 700000 },
      ],
      [
        { paymentMilestoneId: "a", amount: 300000 },
        { paymentMilestoneId: "b", amount: 200000 },
      ],
    );

    expect(summary.scheduledTotal).toBe(1000000);
    expect(summary.received).toBe(500000);
    expect(summary.outstanding).toBe(500000);
    expect(summary.milestones[0]).toEqual({
      paymentMilestoneId: "a",
      scheduled: 300000,
      received: 300000,
      outstanding: 0,
      state: "PAID",
    });
    expect(summary.milestones[1]).toEqual({
      paymentMilestoneId: "b",
      scheduled: 700000,
      received: 200000,
      outstanding: 500000,
      state: "PART_PAID",
    });
  });

  it("counts payments not attributed to an instalment towards the total received", () => {
    const summary = summarisePaymentPlan(
      [{ id: "a", amount: 300000 }],
      [
        { paymentMilestoneId: null, amount: 100000 },
        { paymentMilestoneId: "a", amount: 50000 },
      ],
    );

    expect(summary.received).toBe(150000);
    expect(summary.outstanding).toBe(150000);
    expect(summary.milestones[0]).toEqual({
      paymentMilestoneId: "a",
      scheduled: 300000,
      received: 50000,
      outstanding: 250000,
      state: "PART_PAID",
    });
  });

  it("surfaces a plan with nothing scheduled as owning nothing", () => {
    const summary = summarisePaymentPlan([], []);

    expect(summary).toEqual({
      scheduledTotal: 0,
      received: 0,
      outstanding: 0,
      milestoneCount: 0,
      paymentCount: 0,
      milestones: [],
    });
  });

  it("rounds away floating-point drift in every figure", () => {
    const summary = summarisePaymentPlan(
      [{ id: "a", amount: 0.3 }],
      [{ paymentMilestoneId: "a", amount: 0.1 }],
    );

    expect(summary.received).toBe(0.1);
    expect(summary.outstanding).toBe(0.2);
    expect(summary.milestones[0]!.outstanding).toBe(0.2);
  });
});
