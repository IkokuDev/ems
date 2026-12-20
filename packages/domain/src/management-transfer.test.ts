import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertManagementTransferCompletable,
  assertManagementTransferDetails,
  assertManagementTransferTransition,
  canTransitionManagementTransfer,
  isManagementTransferItemSettled,
  isManagementTransferItemStatus,
  isManagementTransferStatus,
  isManagementTransferType,
  summariseManagementTransfer,
} from "./management-transfer";
import type { ManagementTransferItemStatus } from "./management-transfer";

describe("management transfer vocabulary", () => {
  it("recognises the types, statuses, and item statuses the platform stores", () => {
    expect(isManagementTransferType("DEVELOPER_TO_ASSOCIATION")).toBe(true);
    expect(isManagementTransferType("ASSOCIATION_TO_MANAGER")).toBe(true);
    expect(isManagementTransferType("DEVELOPER_TO_RESIDENT")).toBe(false);
    expect(isManagementTransferStatus("IN_PROGRESS")).toBe(true);
    expect(isManagementTransferStatus("COMPLETED")).toBe(true);
    expect(isManagementTransferStatus("HANDED_OVER")).toBe(false);
    expect(isManagementTransferItemStatus("NOT_APPLICABLE")).toBe(true);
    expect(isManagementTransferItemStatus("COMPLETE")).toBe(true);
    expect(isManagementTransferItemStatus("DONE")).toBe(false);
  });
});

describe("management transfer transitions", () => {
  it("allows the moves a transfer's life takes", () => {
    expect(canTransitionManagementTransfer("DRAFT", "IN_PROGRESS")).toBe(true);
    expect(canTransitionManagementTransfer("DRAFT", "CANCELLED")).toBe(true);
    expect(canTransitionManagementTransfer("IN_PROGRESS", "COMPLETED")).toBe(true);
    expect(canTransitionManagementTransfer("IN_PROGRESS", "CANCELLED")).toBe(true);
  });

  it("refuses a move that skips the work or reopens a settled transfer", () => {
    expect(canTransitionManagementTransfer("DRAFT", "COMPLETED")).toBe(false);
    expect(canTransitionManagementTransfer("COMPLETED", "IN_PROGRESS")).toBe(false);
    expect(canTransitionManagementTransfer("CANCELLED", "IN_PROGRESS")).toBe(false);
    expect(() => assertManagementTransferTransition("DRAFT", "COMPLETED")).toThrow(DomainRuleError);
    expect(() => assertManagementTransferTransition("COMPLETED", "CANCELLED")).toThrow(
      DomainRuleError,
    );
  });
});

describe("isManagementTransferItemSettled", () => {
  it("treats a complete or not-applicable step as settled", () => {
    expect(isManagementTransferItemSettled("COMPLETE")).toBe(true);
    expect(isManagementTransferItemSettled("NOT_APPLICABLE")).toBe(true);
    expect(isManagementTransferItemSettled("PENDING")).toBe(false);
    expect(isManagementTransferItemSettled("IN_PROGRESS")).toBe(false);
  });
});

describe("assertManagementTransferDetails", () => {
  it("accepts a transfer naming both parties", () => {
    expect(() =>
      assertManagementTransferDetails({
        fromPartyName: "Riverbend Developments",
        toPartyName: "Riverbend Residents' Association",
      }),
    ).not.toThrow();
  });

  it("rejects a transfer missing the party handing over", () => {
    expect(() =>
      assertManagementTransferDetails({ fromPartyName: "  ", toPartyName: "Association" }),
    ).toThrow(DomainRuleError);
  });

  it("rejects a transfer missing the party taking on", () => {
    expect(() =>
      assertManagementTransferDetails({ fromPartyName: "Developer", toPartyName: "  " }),
    ).toThrow(DomainRuleError);
  });
});

describe("assertManagementTransferCompletable", () => {
  const settled: { status: ManagementTransferItemStatus }[] = [
    { status: "COMPLETE" },
    { status: "NOT_APPLICABLE" },
  ];

  it("completes when every step is settled and a date is recorded", () => {
    expect(() =>
      assertManagementTransferCompletable(settled, new Date("2026-06-01")),
    ).not.toThrow();
    expect(() => assertManagementTransferCompletable(settled, "2026-06-01")).not.toThrow();
  });

  it("refuses to complete while a checklist step is outstanding", () => {
    const open: { status: ManagementTransferItemStatus }[] = [
      { status: "COMPLETE" },
      { status: "PENDING" },
    ];
    expect(() => assertManagementTransferCompletable(open, new Date("2026-06-01"))).toThrow(
      DomainRuleError,
    );
  });

  it("refuses to complete without an effective date", () => {
    expect(() => assertManagementTransferCompletable(settled, null)).toThrow(DomainRuleError);
  });
});

describe("summariseManagementTransfer", () => {
  it("counts each step status and the outstanding total", () => {
    const items: { status: ManagementTransferItemStatus }[] = [
      { status: "PENDING" },
      { status: "IN_PROGRESS" },
      { status: "COMPLETE" },
      { status: "NOT_APPLICABLE" },
    ];
    expect(summariseManagementTransfer(items)).toEqual({
      total: 4,
      pending: 1,
      inProgress: 1,
      complete: 1,
      notApplicable: 1,
      outstanding: 2,
    });
  });

  it("reports an empty checklist cleanly", () => {
    expect(summariseManagementTransfer([])).toEqual({
      total: 0,
      pending: 0,
      inProgress: 0,
      complete: 0,
      notApplicable: 0,
      outstanding: 0,
    });
  });
});
