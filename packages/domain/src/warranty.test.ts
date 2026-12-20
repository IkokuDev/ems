import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertWarrantyPeriod,
  isWarrantyActive,
  isWarrantyKind,
  isWarrantyStatus,
  warrantyStatus,
} from "./warranty";

describe("isWarrantyKind", () => {
  it("recognises the kinds the platform stores", () => {
    expect(isWarrantyKind("STRUCTURAL")).toBe(true);
    expect(isWarrantyKind("COMPREHENSIVE")).toBe(true);
    expect(isWarrantyKind("DEFECTS")).toBe(false);
  });
});

describe("isWarrantyStatus", () => {
  it("recognises the derived statuses", () => {
    expect(isWarrantyStatus("SCHEDULED")).toBe(true);
    expect(isWarrantyStatus("ACTIVE")).toBe(true);
    expect(isWarrantyStatus("EXPIRED")).toBe(true);
    expect(isWarrantyStatus("OPEN")).toBe(false);
  });
});

describe("warrantyStatus", () => {
  const now = new Date("2026-06-01T00:00:00.000Z");

  it("is scheduled before the period begins", () => {
    expect(warrantyStatus({ startDate: "2026-07-01", endDate: "2026-08-01" }, now)).toBe(
      "SCHEDULED",
    );
  });

  it("is active while the period runs", () => {
    expect(warrantyStatus({ startDate: "2026-05-01", endDate: "2026-07-01" }, now)).toBe("ACTIVE");
  });

  it("is expired once the period is over", () => {
    expect(warrantyStatus({ startDate: "2026-01-01", endDate: "2026-03-01" }, now)).toBe("EXPIRED");
  });

  it("treats a period with no dates as not yet scheduled", () => {
    expect(warrantyStatus({ startDate: null, endDate: null }, now)).toBe("SCHEDULED");
    expect(warrantyStatus({ startDate: "2026-05-01", endDate: null }, now)).toBe("SCHEDULED");
  });
});

describe("isWarrantyActive", () => {
  it("covers only while the period is running", () => {
    const now = new Date("2026-06-01T00:00:00.000Z");
    expect(isWarrantyActive({ startDate: "2026-05-01", endDate: "2026-07-01" }, now)).toBe(true);
    expect(isWarrantyActive({ startDate: "2026-01-01", endDate: "2026-03-01" }, now)).toBe(false);
  });
});

describe("assertWarrantyPeriod", () => {
  it("accepts a labelled period with ordered dates", () => {
    expect(() =>
      assertWarrantyPeriod({
        label: "12-month defects period",
        period: { startDate: "2026-01-01", endDate: "2027-01-01" },
      }),
    ).not.toThrow();
  });

  it("rejects a blank label", () => {
    expect(() =>
      assertWarrantyPeriod({ label: "  ", period: { startDate: null, endDate: null } }),
    ).toThrow(DomainRuleError);
  });

  it("rejects an end that precedes the start", () => {
    expect(() =>
      assertWarrantyPeriod({
        label: "Cover",
        period: { startDate: "2027-01-01", endDate: "2026-01-01" },
      }),
    ).toThrow(DomainRuleError);
  });
});
