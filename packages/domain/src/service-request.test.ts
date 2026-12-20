import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertServiceRequestAcknowledgeable,
  assertServiceRequestCancellable,
  assertServiceRequestCloseable,
  assertServiceRequestDetails,
  assertServiceRequestResolvable,
  assertServiceRequestTarget,
  assertServiceRequestTransition,
  canTransitionServiceRequest,
  isServiceRequestCategory,
  isServiceRequestOpen,
  isServiceRequestPriority,
  isServiceRequestStatus,
  summariseServiceRequests,
} from "./service-request";
import type { ServiceRequestStatus } from "./service-request";

describe("service request vocabulary", () => {
  it("recognises the categories, priorities, and statuses the platform stores", () => {
    expect(isServiceRequestCategory("PLUMBING")).toBe(true);
    expect(isServiceRequestCategory("COMMON_AREA_REPAIR")).toBe(true);
    expect(isServiceRequestCategory("ROOFING")).toBe(false);
    expect(isServiceRequestPriority("URGENT")).toBe(true);
    expect(isServiceRequestPriority("MEDIUM")).toBe(true);
    expect(isServiceRequestPriority("CRITICAL")).toBe(false);
    expect(isServiceRequestStatus("SUBMITTED")).toBe(true);
    expect(isServiceRequestStatus("CANCELLED")).toBe(true);
    expect(isServiceRequestStatus("OPEN")).toBe(false);
  });
});

describe("isServiceRequestOpen", () => {
  it("treats a request being worked as outstanding", () => {
    expect(isServiceRequestOpen("SUBMITTED")).toBe(true);
    expect(isServiceRequestOpen("ACKNOWLEDGED")).toBe(true);
    expect(isServiceRequestOpen("IN_PROGRESS")).toBe(true);
    expect(isServiceRequestOpen("RESOLVED")).toBe(false);
    expect(isServiceRequestOpen("CLOSED")).toBe(false);
    expect(isServiceRequestOpen("CANCELLED")).toBe(false);
  });
});

describe("service request transitions", () => {
  it("allows the moves a request's life takes", () => {
    expect(canTransitionServiceRequest("SUBMITTED", "ACKNOWLEDGED")).toBe(true);
    expect(canTransitionServiceRequest("SUBMITTED", "IN_PROGRESS")).toBe(true);
    expect(canTransitionServiceRequest("ACKNOWLEDGED", "RESOLVED")).toBe(true);
    expect(canTransitionServiceRequest("IN_PROGRESS", "RESOLVED")).toBe(true);
    expect(canTransitionServiceRequest("RESOLVED", "CLOSED")).toBe(true);
  });

  it("refuses a move that would skip the work", () => {
    expect(canTransitionServiceRequest("SUBMITTED", "CLOSED")).toBe(false);
    expect(canTransitionServiceRequest("RESOLVED", "CANCELLED")).toBe(false);
    expect(canTransitionServiceRequest("CLOSED", "IN_PROGRESS")).toBe(false);
    expect(() => assertServiceRequestTransition("SUBMITTED", "CLOSED")).toThrow(DomainRuleError);
    expect(() => assertServiceRequestTransition("CANCELLED", "IN_PROGRESS")).toThrow(
      DomainRuleError,
    );
  });
});

describe("assertServiceRequestTarget", () => {
  it("accepts a request aimed at exactly one thing", () => {
    expect(() =>
      assertServiceRequestTarget({ unitId: "unit_1", estateAssetId: null }),
    ).not.toThrow();
    expect(() =>
      assertServiceRequestTarget({ unitId: null, estateAssetId: "asset_1" }),
    ).not.toThrow();
  });

  it("refuses a request aimed at both a unit and a shared asset", () => {
    expect(() =>
      assertServiceRequestTarget({ unitId: "unit_1", estateAssetId: "asset_1" }),
    ).toThrow(DomainRuleError);
  });

  it("refuses a request aimed at nothing", () => {
    expect(() => assertServiceRequestTarget({ unitId: null, estateAssetId: null })).toThrow(
      DomainRuleError,
    );
  });
});

describe("assertServiceRequestDetails", () => {
  it("accepts a titled request", () => {
    expect(() => assertServiceRequestDetails({ title: "Leaking tap" })).not.toThrow();
  });

  it("rejects a blank title", () => {
    expect(() => assertServiceRequestDetails({ title: "  " })).toThrow(DomainRuleError);
  });
});

describe("service request step guards", () => {
  it("acknowledges only a submitted request", () => {
    expect(() => assertServiceRequestAcknowledgeable("SUBMITTED")).not.toThrow();
    expect(() => assertServiceRequestAcknowledgeable("IN_PROGRESS")).toThrow(DomainRuleError);
  });

  it("resolves only an acknowledged or in-progress request", () => {
    expect(() => assertServiceRequestResolvable("ACKNOWLEDGED")).not.toThrow();
    expect(() => assertServiceRequestResolvable("IN_PROGRESS")).not.toThrow();
    expect(() => assertServiceRequestResolvable("SUBMITTED")).toThrow(DomainRuleError);
  });

  it("closes only a resolved request", () => {
    expect(() => assertServiceRequestCloseable("RESOLVED")).not.toThrow();
    expect(() => assertServiceRequestCloseable("IN_PROGRESS")).toThrow(DomainRuleError);
  });

  it("cancels only an outstanding request", () => {
    expect(() => assertServiceRequestCancellable("SUBMITTED")).not.toThrow();
    expect(() => assertServiceRequestCancellable("IN_PROGRESS")).not.toThrow();
    expect(() => assertServiceRequestCancellable("CLOSED")).toThrow(DomainRuleError);
  });
});

describe("summariseServiceRequests", () => {
  it("counts each status and the outstanding total", () => {
    const requests: { status: ServiceRequestStatus }[] = [
      { status: "SUBMITTED" },
      { status: "ACKNOWLEDGED" },
      { status: "IN_PROGRESS" },
      { status: "RESOLVED" },
      { status: "CLOSED" },
      { status: "CANCELLED" },
    ];
    expect(summariseServiceRequests(requests)).toEqual({
      total: 6,
      submitted: 1,
      acknowledged: 1,
      inProgress: 1,
      resolved: 1,
      closed: 1,
      cancelled: 1,
      outstanding: 3,
    });
  });

  it("reports an empty list cleanly", () => {
    expect(summariseServiceRequests([])).toEqual({
      total: 0,
      submitted: 0,
      acknowledged: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      cancelled: 0,
      outstanding: 0,
    });
  });
});
