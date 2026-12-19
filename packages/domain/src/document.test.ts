import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertDocumentApprovable,
  assertDocumentEditable,
  assertDocumentShareable,
  clientVisibleDocuments,
  isDocumentApprovalStatus,
  isDocumentCategory,
  isDocumentStatus,
  isDocumentExpired,
  nextVersionNumber,
  summariseDocumentRegister,
} from "./document";

describe("document vocabulary guards", () => {
  it("recognises the categories the register accepts", () => {
    expect(isDocumentCategory("CONTRACT")).toBe(true);
    expect(isDocumentCategory("OTHER")).toBe(true);
    expect(isDocumentCategory("NOPE")).toBe(false);
  });

  it("recognises the statuses and approval statuses", () => {
    expect(isDocumentStatus("ACTIVE")).toBe(true);
    expect(isDocumentStatus("ARCHIVED")).toBe(true);
    expect(isDocumentStatus("GONE")).toBe(false);
    expect(isDocumentApprovalStatus("PENDING")).toBe(true);
    expect(isDocumentApprovalStatus("APPROVED")).toBe(true);
    expect(isDocumentApprovalStatus("MAYBE")).toBe(false);
  });
});

describe("nextVersionNumber", () => {
  it("starts at one for the first version", () => {
    expect(nextVersionNumber([])).toBe(1);
  });

  it("returns one more than the highest recorded version", () => {
    expect(nextVersionNumber([1])).toBe(2);
    expect(nextVersionNumber([1, 2, 3])).toBe(4);
  });

  it("never moves backwards when an earlier version is missing", () => {
    expect(nextVersionNumber([1, 3])).toBe(4);
  });
});

describe("document status gates", () => {
  it("changes only a draft or active document", () => {
    expect(() => assertDocumentEditable("DRAFT")).not.toThrow();
    expect(() => assertDocumentEditable("ACTIVE")).not.toThrow();
    expect(() => assertDocumentEditable("SUPERSEDED")).toThrow(DomainRuleError);
    expect(() => assertDocumentEditable("ARCHIVED")).toThrow(DomainRuleError);
  });

  it("approves only a document that has a version and is not already approved", () => {
    expect(() =>
      assertDocumentApprovable({ versionCount: 1, approvalStatus: "NOT_REQUIRED" }),
    ).not.toThrow();
    expect(() => assertDocumentApprovable({ versionCount: 0, approvalStatus: "PENDING" })).toThrow(
      DomainRuleError,
    );
    expect(() => assertDocumentApprovable({ versionCount: 2, approvalStatus: "APPROVED" })).toThrow(
      DomainRuleError,
    );
  });

  it("shares only an approved, unarchived document", () => {
    expect(() =>
      assertDocumentShareable({ status: "ACTIVE", approvalStatus: "APPROVED" }),
    ).not.toThrow();
    expect(() =>
      assertDocumentShareable({ status: "ARCHIVED", approvalStatus: "APPROVED" }),
    ).toThrow(DomainRuleError);
    expect(() => assertDocumentShareable({ status: "ACTIVE", approvalStatus: "PENDING" })).toThrow(
      DomainRuleError,
    );
  });
});

describe("isDocumentExpired", () => {
  const now = new Date("2026-06-15T00:00:00.000Z");

  it("treats an undated document as never expiring", () => {
    expect(isDocumentExpired(null, now)).toBe(false);
  });

  it("detects a date in the past", () => {
    expect(isDocumentExpired("2026-06-14", now)).toBe(true);
  });

  it("leaves a date today or in the future unexpired", () => {
    expect(isDocumentExpired("2026-06-15", now)).toBe(false);
    expect(isDocumentExpired("2026-07-01", now)).toBe(false);
  });
});

describe("clientVisibleDocuments", () => {
  it("keeps only shared, unarchived documents", () => {
    const documents = [
      { id: "a", sharedWithClient: true, status: "ACTIVE" },
      { id: "b", sharedWithClient: false, status: "ACTIVE" },
      { id: "c", sharedWithClient: true, status: "ARCHIVED" },
    ];

    expect(clientVisibleDocuments(documents).map((document) => document.id)).toEqual(["a"]);
  });
});

describe("summariseDocumentRegister", () => {
  const now = new Date("2026-06-15T00:00:00.000Z");

  it("counts an empty register as zeros", () => {
    expect(summariseDocumentRegister([], now)).toEqual({
      total: 0,
      byStatus: { DRAFT: 0, ACTIVE: 0, SUPERSEDED: 0, ARCHIVED: 0 },
      pendingApproval: 0,
      sharedWithClient: 0,
      expired: 0,
    });
  });

  it("rolls the register up into the counts the screen shows", () => {
    const summary = summariseDocumentRegister(
      [
        {
          status: "ACTIVE",
          approvalStatus: "APPROVED",
          sharedWithClient: true,
          expiresOn: "2026-06-14",
        },
        {
          status: "ACTIVE",
          approvalStatus: "PENDING",
          sharedWithClient: false,
          expiresOn: null,
        },
        {
          status: "DRAFT",
          approvalStatus: "NOT_REQUIRED",
          sharedWithClient: false,
          expiresOn: "2026-12-31",
        },
      ],
      now,
    );

    expect(summary.total).toBe(3);
    expect(summary.byStatus.ACTIVE).toBe(2);
    expect(summary.byStatus.DRAFT).toBe(1);
    expect(summary.pendingApproval).toBe(1);
    expect(summary.sharedWithClient).toBe(1);
    expect(summary.expired).toBe(1);
  });
});
