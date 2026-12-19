import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  MAX_REPORT_HIGHLIGHTS,
  MAX_REPORT_SECTIONS,
  assertReportApprovable,
  assertReportEditable,
  assertReportHighlights,
  assertReportShareable,
  assertReportTemplateSections,
  normaliseReportHighlights,
  normaliseReportSections,
} from "./report";

describe("normaliseReportSections", () => {
  it("trims each section and drops the blank ones", () => {
    expect(normaliseReportSections([" Progress ", "", "  ", "Risks"])).toEqual([
      "Progress",
      "Risks",
    ]);
  });
});

describe("assertReportTemplateSections", () => {
  it("accepts a template with at least one named section", () => {
    expect(() => assertReportTemplateSections(["Progress"])).not.toThrow();
  });

  it("rejects a template with no usable sections", () => {
    expect(() => assertReportTemplateSections([])).toThrow(DomainRuleError);
    expect(() => assertReportTemplateSections(["  ", ""])).toThrow(DomainRuleError);
  });

  it("rejects a template beyond the supported section count", () => {
    const tooMany = Array.from({ length: MAX_REPORT_SECTIONS + 1 }, (_, index) => `S${index}`);
    expect(() => assertReportTemplateSections(tooMany)).toThrow(DomainRuleError);
  });
});

describe("report highlight bounds", () => {
  it("accepts an empty list", () => {
    expect(() => assertReportHighlights([])).not.toThrow();
  });

  it("rejects more highlights than the platform stores", () => {
    const tooMany = Array.from({ length: MAX_REPORT_HIGHLIGHTS + 1 }, (_, index) => `H${index}`);
    expect(() => assertReportHighlights(tooMany)).toThrow(DomainRuleError);
  });

  it("ignores blank highlights when counting", () => {
    const padded = Array.from({ length: MAX_REPORT_HIGHLIGHTS + 5 }, () => "  ");
    expect(normaliseReportHighlights(padded)).toEqual([]);
    expect(() => assertReportHighlights(padded)).not.toThrow();
  });
});

describe("report status gates", () => {
  it("changes only a draft report", () => {
    expect(() => assertReportEditable("DRAFT")).not.toThrow();
    expect(() => assertReportEditable("APPROVED")).toThrow(DomainRuleError);
    expect(() => assertReportEditable("SHARED")).toThrow(DomainRuleError);
  });

  it("approves only a draft report", () => {
    expect(() => assertReportApprovable("DRAFT")).not.toThrow();
    expect(() => assertReportApprovable("APPROVED")).toThrow(DomainRuleError);
    expect(() => assertReportApprovable("SHARED")).toThrow(DomainRuleError);
  });

  it("shares only an approved report", () => {
    expect(() => assertReportShareable("APPROVED")).not.toThrow();
    expect(() => assertReportShareable("DRAFT")).toThrow(DomainRuleError);
    expect(() => assertReportShareable("SHARED")).toThrow(DomainRuleError);
  });
});
