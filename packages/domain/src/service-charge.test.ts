import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertServiceChargeAmount,
  assertServiceChargePeriod,
  isServiceChargeOutstanding,
  isServiceChargeStatus,
  summariseServiceCharges,
} from "./service-charge";
import type { ServiceChargeStatus } from "./service-charge";

describe("service charge vocabulary", () => {
  it("recognises the statuses the platform stores", () => {
    expect(isServiceChargeStatus("DRAFT")).toBe(true);
    expect(isServiceChargeStatus("ISSUED")).toBe(true);
    expect(isServiceChargeStatus("PAID")).toBe(true);
    expect(isServiceChargeStatus("VOID")).toBe(true);
    expect(isServiceChargeStatus("OVERDUE")).toBe(false);
  });
});

describe("isServiceChargeOutstanding", () => {
  it("treats an issued statement as outstanding", () => {
    expect(isServiceChargeOutstanding("ISSUED")).toBe(true);
    expect(isServiceChargeOutstanding("DRAFT")).toBe(false);
    expect(isServiceChargeOutstanding("PAID")).toBe(false);
    expect(isServiceChargeOutstanding("VOID")).toBe(false);
  });
});

describe("assertServiceChargeAmount", () => {
  it("accepts a non-negative amount given as a number or a string", () => {
    expect(() => assertServiceChargeAmount({ amount: 0 })).not.toThrow();
    expect(() => assertServiceChargeAmount({ amount: 1500 })).not.toThrow();
    expect(() => assertServiceChargeAmount({ amount: "1500.50" })).not.toThrow();
  });

  it("accepts a statement with no amount recorded yet", () => {
    expect(() => assertServiceChargeAmount({ amount: null })).not.toThrow();
  });

  it("rejects a negative amount", () => {
    expect(() => assertServiceChargeAmount({ amount: -1 })).toThrow(DomainRuleError);
  });

  it("rejects an amount that is not a number", () => {
    expect(() => assertServiceChargeAmount({ amount: "not-a-number" })).toThrow(DomainRuleError);
  });
});

describe("assertServiceChargePeriod", () => {
  it("accepts a labelled period", () => {
    expect(() => assertServiceChargePeriod({ periodLabel: "2026 Q1" })).not.toThrow();
  });

  it("rejects a blank period label", () => {
    expect(() => assertServiceChargePeriod({ periodLabel: "  " })).toThrow(DomainRuleError);
  });
});

describe("summariseServiceCharges", () => {
  it("counts each status and the outstanding total", () => {
    const statements: { status: ServiceChargeStatus }[] = [
      { status: "DRAFT" },
      { status: "ISSUED" },
      { status: "ISSUED" },
      { status: "PAID" },
      { status: "VOID" },
    ];
    expect(summariseServiceCharges(statements)).toEqual({
      total: 5,
      drafted: 1,
      issued: 2,
      paid: 1,
      voided: 1,
      outstanding: 2,
    });
  });

  it("reports an empty list cleanly", () => {
    expect(summariseServiceCharges([])).toEqual({
      total: 0,
      drafted: 0,
      issued: 0,
      paid: 0,
      voided: 0,
      outstanding: 0,
    });
  });
});
