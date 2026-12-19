import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertInspectionDetails,
  isInspectionSettled,
  isInspectionStatus,
  isInspectionType,
} from "./inspection";

describe("inspection vocabulary", () => {
  it("recognises the types and statuses the platform stores", () => {
    expect(isInspectionType("SNAGGING")).toBe(true);
    expect(isInspectionType("ELECTRICAL")).toBe(false);
    expect(isInspectionStatus("COMPLETED_WITH_SNAGS")).toBe(true);
    expect(isInspectionStatus("DONE")).toBe(false);
  });
});

describe("isInspectionSettled", () => {
  it("treats completed and cancelled inspections as settled", () => {
    expect(isInspectionSettled("COMPLETED")).toBe(true);
    expect(isInspectionSettled("COMPLETED_WITH_SNAGS")).toBe(true);
    expect(isInspectionSettled("CANCELLED")).toBe(true);
    expect(isInspectionSettled("SCHEDULED")).toBe(false);
    expect(isInspectionSettled("IN_PROGRESS")).toBe(false);
  });
});

describe("assertInspectionDetails", () => {
  it("accepts a scheduled inspection with no snags", () => {
    expect(() =>
      assertInspectionDetails({ inspectionType: "MEP", status: "SCHEDULED", openSnags: 0 }),
    ).not.toThrow();
  });

  it("accepts a clean completion with zero snags", () => {
    expect(() =>
      assertInspectionDetails({ inspectionType: "FINAL", status: "COMPLETED", openSnags: 0 }),
    ).not.toThrow();
  });

  it("accepts a completion with snags when at least one is recorded", () => {
    expect(() =>
      assertInspectionDetails({
        inspectionType: "SNAGGING",
        status: "COMPLETED_WITH_SNAGS",
        openSnags: 4,
      }),
    ).not.toThrow();
  });

  it("rejects a completed inspection that leaves open snags", () => {
    expect(() =>
      assertInspectionDetails({ inspectionType: "FINAL", status: "COMPLETED", openSnags: 2 }),
    ).toThrow(DomainRuleError);
  });

  it("rejects a snag completion with no snags", () => {
    expect(() =>
      assertInspectionDetails({
        inspectionType: "SNAGGING",
        status: "COMPLETED_WITH_SNAGS",
        openSnags: 0,
      }),
    ).toThrow(DomainRuleError);
  });

  it("rejects a negative or fractional snag count", () => {
    expect(() =>
      assertInspectionDetails({ inspectionType: "MEP", status: "IN_PROGRESS", openSnags: -1 }),
    ).toThrow(DomainRuleError);
    expect(() =>
      assertInspectionDetails({ inspectionType: "MEP", status: "IN_PROGRESS", openSnags: 1.5 }),
    ).toThrow(DomainRuleError);
  });
});
