import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertSiteVisitCancellable,
  assertSiteVisitCompletable,
  assertSiteVisitDetails,
  assertSiteVisitSchedulable,
  assertSiteVisitStatusTransition,
  canTransitionSiteVisitStatus,
  isSiteVisitSettled,
  isSiteVisitType,
} from "./site-visit";

describe("site visit vocabulary", () => {
  it("recognises physical and virtual visits", () => {
    expect(isSiteVisitType("PHYSICAL")).toBe(true);
    expect(isSiteVisitType("VIRTUAL")).toBe(true);
    expect(isSiteVisitType("REMOTE")).toBe(false);
  });

  it("treats completed, cancelled, and no-show visits as settled", () => {
    expect(isSiteVisitSettled("COMPLETED")).toBe(true);
    expect(isSiteVisitSettled("CANCELLED")).toBe(true);
    expect(isSiteVisitSettled("NO_SHOW")).toBe(true);
    expect(isSiteVisitSettled("SCHEDULED")).toBe(false);
  });
});

describe("site visit status transitions", () => {
  it("moves a request onto the calendar and then to done", () => {
    expect(canTransitionSiteVisitStatus("REQUESTED", "SCHEDULED")).toBe(true);
    expect(canTransitionSiteVisitStatus("SCHEDULED", "COMPLETED")).toBe(true);
    expect(() => assertSiteVisitStatusTransition("REQUESTED", "SCHEDULED")).not.toThrow();
  });

  it("refuses a move the journey does not allow", () => {
    expect(canTransitionSiteVisitStatus("REQUESTED", "COMPLETED")).toBe(false);
    expect(() => assertSiteVisitStatusTransition("REQUESTED", "COMPLETED")).toThrow(
      DomainRuleError,
    );
  });

  it("refuses a no-op change", () => {
    expect(() => assertSiteVisitStatusTransition("SCHEDULED", "SCHEDULED")).toThrow(
      DomainRuleError,
    );
  });

  it("refuses an unknown status", () => {
    expect(() => assertSiteVisitStatusTransition("REQUESTED", "PENDING")).toThrow(DomainRuleError);
  });

  it("cannot leave a settled visit", () => {
    expect(canTransitionSiteVisitStatus("COMPLETED", "CANCELLED")).toBe(false);
    expect(canTransitionSiteVisitStatus("NO_SHOW", "SCHEDULED")).toBe(false);
  });
});

describe("site visit gates", () => {
  it("schedules only a requested visit", () => {
    expect(() => assertSiteVisitSchedulable("REQUESTED")).not.toThrow();
    expect(() => assertSiteVisitSchedulable("SCHEDULED")).toThrow(DomainRuleError);
  });

  it("completes only a scheduled visit", () => {
    expect(() => assertSiteVisitCompletable("SCHEDULED")).not.toThrow();
    expect(() => assertSiteVisitCompletable("REQUESTED")).toThrow(DomainRuleError);
  });

  it("cancels a requested or scheduled visit", () => {
    expect(() => assertSiteVisitCancellable("REQUESTED")).not.toThrow();
    expect(() => assertSiteVisitCancellable("SCHEDULED")).not.toThrow();
    expect(() => assertSiteVisitCancellable("COMPLETED")).toThrow(DomainRuleError);
  });
});

describe("assertSiteVisitDetails", () => {
  it("accepts a physical visit without a meeting link", () => {
    expect(() => assertSiteVisitDetails({ type: "PHYSICAL" })).not.toThrow();
  });

  it("requires a meeting link for a virtual visit", () => {
    expect(() => assertSiteVisitDetails({ type: "VIRTUAL" })).toThrow(DomainRuleError);
    expect(() => assertSiteVisitDetails({ type: "VIRTUAL", meetingLink: "  " })).toThrow(
      DomainRuleError,
    );
    expect(() =>
      assertSiteVisitDetails({ type: "VIRTUAL", meetingLink: "https://meet.example.com/abc" }),
    ).not.toThrow();
  });

  it("rejects a confirmed date before the requested date", () => {
    expect(() =>
      assertSiteVisitDetails({
        type: "PHYSICAL",
        requestedDate: "2026-12-20T10:00:00Z",
        confirmedDate: "2026-12-19T10:00:00Z",
      }),
    ).toThrow(DomainRuleError);
  });

  it("accepts a confirmed date on or after the requested date", () => {
    expect(() =>
      assertSiteVisitDetails({
        type: "PHYSICAL",
        requestedDate: "2026-12-20T10:00:00Z",
        confirmedDate: "2026-12-21T10:00:00Z",
      }),
    ).not.toThrow();
  });
});
