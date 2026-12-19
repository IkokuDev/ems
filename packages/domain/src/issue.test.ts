import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertClientIssueDetails,
  assertClientIssueRespondable,
  isClientIssueCategory,
  isClientIssueOpen,
  isClientIssueStatus,
} from "./issue";

describe("issue vocabulary", () => {
  it("recognises the categories and statuses the platform stores", () => {
    expect(isClientIssueCategory("DEFECT")).toBe(true);
    expect(isClientIssueCategory("OTHER")).toBe(false);
    expect(isClientIssueStatus("IN_PROGRESS")).toBe(true);
    expect(isClientIssueStatus("ARCHIVED")).toBe(false);
  });
});

describe("isClientIssueOpen", () => {
  it("counts only unresolved issues as open", () => {
    expect(isClientIssueOpen("OPEN")).toBe(true);
    expect(isClientIssueOpen("IN_PROGRESS")).toBe(true);
    expect(isClientIssueOpen("RESOLVED")).toBe(false);
    expect(isClientIssueOpen("CLOSED")).toBe(false);
  });
});

describe("assertClientIssueDetails", () => {
  it("accepts a titled issue in a known category", () => {
    expect(() =>
      assertClientIssueDetails({ title: "Leak in kitchen", category: "DEFECT" }),
    ).not.toThrow();
  });

  it("rejects a title shorter than three characters", () => {
    expect(() => assertClientIssueDetails({ title: "Hi", category: "QUESTION" })).toThrow(
      DomainRuleError,
    );
  });

  it("treats a whitespace-only title as blank", () => {
    expect(() => assertClientIssueDetails({ title: "   ", category: "QUESTION" })).toThrow(
      DomainRuleError,
    );
  });

  it("rejects an unknown category", () => {
    expect(() =>
      // @ts-expect-error deliberately outside the union
      assertClientIssueDetails({ title: "Leak in kitchen", category: "OTHER" }),
    ).toThrow(DomainRuleError);
  });
});

describe("assertClientIssueRespondable", () => {
  it("allows answering an open or in-progress issue", () => {
    expect(() => assertClientIssueRespondable("OPEN")).not.toThrow();
    expect(() => assertClientIssueRespondable("IN_PROGRESS")).not.toThrow();
    expect(() => assertClientIssueRespondable("RESOLVED")).not.toThrow();
  });

  it("refuses to answer a closed issue", () => {
    expect(() => assertClientIssueRespondable("CLOSED")).toThrow(DomainRuleError);
  });
});
