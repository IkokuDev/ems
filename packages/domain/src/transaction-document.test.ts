import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertTransactionDocumentAcknowledgeable,
  assertTransactionDocumentStatusTransition,
  canTransitionTransactionDocumentStatus,
  clientVisibleTransactionDocuments,
  groupTransactionDocuments,
  isTransactionDocumentGroup,
  isTransactionDocumentSettled,
  isTransactionDocumentStatus,
  isTransactionDocumentType,
  summariseTransactionChecklist,
} from "./transaction-document";

describe("transaction document vocabulary", () => {
  it("recognises declared types and statuses", () => {
    expect(isTransactionDocumentType("ALLOCATION_LETTER")).toBe(true);
    expect(isTransactionDocumentType("INVOICE")).toBe(false);
    expect(isTransactionDocumentStatus("UNDER_REVIEW")).toBe(true);
    expect(isTransactionDocumentStatus("DRAFT")).toBe(false);
  });

  it("recognises declared checklist groups", () => {
    expect(isTransactionDocumentGroup("AGREEMENT")).toBe(true);
    expect(isTransactionDocumentGroup("OTHER")).toBe(true);
    expect(isTransactionDocumentGroup("WARRANTY")).toBe(false);
  });

  it("treats approved and waived items as settled", () => {
    expect(isTransactionDocumentSettled("APPROVED")).toBe(true);
    expect(isTransactionDocumentSettled("WAIVED")).toBe(true);
    expect(isTransactionDocumentSettled("OUTSTANDING")).toBe(false);
  });
});

describe("transaction document status transitions", () => {
  it("moves an outstanding item through review to approval", () => {
    expect(canTransitionTransactionDocumentStatus("OUTSTANDING", "REQUESTED")).toBe(true);
    expect(canTransitionTransactionDocumentStatus("RECEIVED", "APPROVED")).toBe(true);
    expect(() =>
      assertTransactionDocumentStatusTransition("OUTSTANDING", "REQUESTED"),
    ).not.toThrow();
  });

  it("refuses a move the journey does not allow", () => {
    expect(canTransitionTransactionDocumentStatus("OUTSTANDING", "APPROVED")).toBe(false);
    expect(() => assertTransactionDocumentStatusTransition("OUTSTANDING", "APPROVED")).toThrow(
      DomainRuleError,
    );
  });

  it("refuses a no-op change", () => {
    expect(() => assertTransactionDocumentStatusTransition("RECEIVED", "RECEIVED")).toThrow(
      DomainRuleError,
    );
  });

  it("refuses an unknown status", () => {
    expect(() => assertTransactionDocumentStatusTransition("RECEIVED", "FILED")).toThrow(
      DomainRuleError,
    );
  });

  it("lets a rejected item be resubmitted", () => {
    expect(canTransitionTransactionDocumentStatus("REJECTED", "RECEIVED")).toBe(true);
  });

  it("cannot leave a settled item", () => {
    expect(canTransitionTransactionDocumentStatus("APPROVED", "REJECTED")).toBe(false);
    expect(canTransitionTransactionDocumentStatus("WAIVED", "REQUESTED")).toBe(false);
  });
});

describe("clientVisibleTransactionDocuments", () => {
  it("shows only client-marked documents", () => {
    const documents = [
      { id: "a", clientVisible: true },
      { id: "b", clientVisible: false },
      { id: "c", clientVisible: true },
    ];

    expect(clientVisibleTransactionDocuments(documents).map((document) => document.id)).toEqual([
      "a",
      "c",
    ]);
  });
});

describe("summariseTransactionChecklist", () => {
  it("counts the total, the approved, and the still-outstanding items", () => {
    const summary = summariseTransactionChecklist([
      { status: "APPROVED" },
      { status: "WAIVED" },
      { status: "OUTSTANDING" },
      { status: "UNDER_REVIEW" },
    ]);

    expect(summary).toEqual({ total: 4, approved: 1, outstanding: 2 });
  });

  it("returns an empty summary for no documents", () => {
    expect(summariseTransactionChecklist([])).toEqual({ total: 0, approved: 0, outstanding: 0 });
  });
});

describe("assertTransactionDocumentAcknowledgeable", () => {
  it("allows a client to acknowledge an approved document they have not yet acknowledged", () => {
    expect(() => assertTransactionDocumentAcknowledgeable("APPROVED", null)).not.toThrow();
  });

  it("refuses a document the developer has not approved yet", () => {
    expect(() => assertTransactionDocumentAcknowledgeable("UNDER_REVIEW", null)).toThrow(
      DomainRuleError,
    );
    expect(() => assertTransactionDocumentAcknowledgeable("OUTSTANDING", null)).toThrow(
      DomainRuleError,
    );
  });

  it("refuses a second acknowledgement", () => {
    expect(() =>
      assertTransactionDocumentAcknowledgeable("APPROVED", new Date("2026-01-01T00:00:00Z")),
    ).toThrow(DomainRuleError);
  });
});

describe("groupTransactionDocuments", () => {
  it("groups rows into their checklist sections in declared order", () => {
    const sections = groupTransactionDocuments([
      { id: "a", group: "AGREEMENT" as const },
      { id: "b", group: "IDENTITY" as const },
      { id: "c", group: "AGREEMENT" as const },
    ]);

    expect(sections.map((section) => section.group)).toEqual(["AGREEMENT", "IDENTITY"]);
    expect(sections[0]?.documents.map((document) => document.id)).toEqual(["a", "c"]);
    expect(sections[1]?.documents.map((document) => document.id)).toEqual(["b"]);
  });

  it("omits empty sections", () => {
    const sections = groupTransactionDocuments([{ id: "a", group: "TITLE" as const }]);

    expect(sections).toHaveLength(1);
    expect(sections[0]?.group).toBe("TITLE");
  });

  it("returns no sections for no documents", () => {
    expect(groupTransactionDocuments([])).toEqual([]);
  });
});
