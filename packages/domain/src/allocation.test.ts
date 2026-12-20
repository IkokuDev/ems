import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  allocationBasis,
  assertAllocationAcceptable,
  assertAllocationCancellable,
  assertAllocationIssuable,
  assertAllocationStatusTransition,
  canTransitionAllocationStatus,
  isAllocationStatus,
  isTerminalAllocationStatus,
} from "./allocation";

describe("allocation vocabulary", () => {
  it("recognises declared statuses", () => {
    expect(isAllocationStatus("ISSUED")).toBe(true);
    expect(isAllocationStatus("RESERVED")).toBe(false);
    expect(isTerminalAllocationStatus("ACCEPTED")).toBe(true);
    expect(isTerminalAllocationStatus("DRAFT")).toBe(false);
  });
});

describe("allocation status transitions", () => {
  it("issues a draft and then records acceptance", () => {
    expect(canTransitionAllocationStatus("DRAFT", "ISSUED")).toBe(true);
    expect(canTransitionAllocationStatus("ISSUED", "ACCEPTED")).toBe(true);
    expect(() => assertAllocationStatusTransition("DRAFT", "ISSUED")).not.toThrow();
  });

  it("refuses a move the journey does not allow", () => {
    expect(canTransitionAllocationStatus("DRAFT", "ACCEPTED")).toBe(false);
    expect(() => assertAllocationStatusTransition("DRAFT", "ACCEPTED")).toThrow(DomainRuleError);
  });

  it("refuses a no-op change", () => {
    expect(() => assertAllocationStatusTransition("ISSUED", "ISSUED")).toThrow(DomainRuleError);
  });

  it("refuses an unknown status", () => {
    expect(() => assertAllocationStatusTransition("ISSUED", "GIVEN")).toThrow(DomainRuleError);
  });

  it("cannot leave a terminal allocation", () => {
    expect(canTransitionAllocationStatus("ACCEPTED", "CANCELLED")).toBe(false);
  });
});

describe("allocation gates", () => {
  it("issues only a draft", () => {
    expect(() => assertAllocationIssuable("DRAFT")).not.toThrow();
    expect(() => assertAllocationIssuable("ISSUED")).toThrow(DomainRuleError);
  });

  it("accepts only an issued allocation", () => {
    expect(() => assertAllocationAcceptable("ISSUED")).not.toThrow();
    expect(() => assertAllocationAcceptable("DRAFT")).toThrow(DomainRuleError);
  });

  it("cancels a draft or issued allocation", () => {
    expect(() => assertAllocationCancellable("DRAFT")).not.toThrow();
    expect(() => assertAllocationCancellable("ISSUED")).not.toThrow();
    expect(() => assertAllocationCancellable("ACCEPTED")).toThrow(DomainRuleError);
  });
});

describe("allocationBasis", () => {
  it("reports a reservation-backed allocation", () => {
    expect(allocationBasis({ reservationId: "res-1" })).toBe("RESERVATION");
  });

  it("reports a direct allocation", () => {
    expect(allocationBasis({ reservationId: null })).toBe("DIRECT");
    expect(allocationBasis({})).toBe("DIRECT");
  });
});
