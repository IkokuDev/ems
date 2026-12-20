import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertDefectAcknowledgeable,
  assertDefectCloseable,
  assertDefectConfirmable,
  assertDefectDetails,
  assertDefectEscalatable,
  assertDefectReopenable,
  assertDefectResolvable,
  assertDefectTransition,
  canTransitionDefect,
  isDefectInProgressStatus,
  isDefectOpen,
  isDefectStatus,
  summariseDefects,
} from "./defect";
import type { DefectStatus } from "./defect";

describe("isDefectStatus", () => {
  it("recognises the statuses the platform stores", () => {
    expect(isDefectStatus("REPORTED")).toBe(true);
    expect(isDefectStatus("ESCALATED")).toBe(true);
    expect(isDefectStatus("CLOSED")).toBe(true);
    expect(isDefectStatus("OPEN")).toBe(false);
  });
});

describe("isDefectOpen", () => {
  it("treats a case as outstanding until it is confirmed and closed", () => {
    expect(isDefectOpen("REPORTED")).toBe(true);
    expect(isDefectOpen("RESOLVED")).toBe(true);
    expect(isDefectOpen("CONFIRMED")).toBe(false);
    expect(isDefectOpen("CLOSED")).toBe(false);
  });
});

describe("isDefectInProgressStatus", () => {
  it("treats an acknowledged, worked, or reopened case as in progress", () => {
    expect(isDefectInProgressStatus("ACKNOWLEDGED")).toBe(true);
    expect(isDefectInProgressStatus("IN_PROGRESS")).toBe(true);
    expect(isDefectInProgressStatus("REOPENED")).toBe(true);
    expect(isDefectInProgressStatus("REPORTED")).toBe(false);
  });
});

describe("defect transitions", () => {
  it("allows the moves a case's life takes", () => {
    expect(canTransitionDefect("REPORTED", "ACKNOWLEDGED")).toBe(true);
    expect(canTransitionDefect("ACKNOWLEDGED", "IN_PROGRESS")).toBe(true);
    expect(canTransitionDefect("IN_PROGRESS", "RESOLVED")).toBe(true);
    expect(canTransitionDefect("RESOLVED", "CONFIRMED")).toBe(true);
    expect(canTransitionDefect("RESOLVED", "REOPENED")).toBe(true);
    expect(canTransitionDefect("CONFIRMED", "CLOSED")).toBe(true);
    expect(canTransitionDefect("CONFIRMED", "REOPENED")).toBe(true);
    expect(canTransitionDefect("REOPENED", "IN_PROGRESS")).toBe(true);
  });

  it("refuses a move that would skip the work", () => {
    expect(canTransitionDefect("REPORTED", "CONFIRMED")).toBe(false);
    expect(canTransitionDefect("CLOSED", "REOPENED")).toBe(false);
    expect(() => assertDefectTransition("REPORTED", "CLOSED")).toThrow(DomainRuleError);
    expect(() => assertDefectTransition("CLOSED", "ACKNOWLEDGED")).toThrow(DomainRuleError);
  });
});

describe("assertDefectDetails", () => {
  it("accepts a titled defect", () => {
    expect(() => assertDefectDetails({ title: "Extractor fan not working" })).not.toThrow();
  });

  it("rejects a blank title", () => {
    expect(() => assertDefectDetails({ title: "   " })).toThrow(DomainRuleError);
  });
});

describe("defect step guards", () => {
  it("acknowledges only a reported or escalated case", () => {
    expect(() => assertDefectAcknowledgeable("REPORTED")).not.toThrow();
    expect(() => assertDefectAcknowledgeable("ESCALATED")).not.toThrow();
    expect(() => assertDefectAcknowledgeable("IN_PROGRESS")).toThrow(DomainRuleError);
  });

  it("resolves only a case the organisation is working", () => {
    expect(() => assertDefectResolvable("ACKNOWLEDGED")).not.toThrow();
    expect(() => assertDefectResolvable("IN_PROGRESS")).not.toThrow();
    expect(() => assertDefectResolvable("REOPENED")).not.toThrow();
    expect(() => assertDefectResolvable("REPORTED")).toThrow(DomainRuleError);
  });

  it("confirms only a resolved case", () => {
    expect(() => assertDefectConfirmable("RESOLVED")).not.toThrow();
    expect(() => assertDefectConfirmable("IN_PROGRESS")).toThrow(DomainRuleError);
  });

  it("reopens only a resolved or confirmed case", () => {
    expect(() => assertDefectReopenable("RESOLVED")).not.toThrow();
    expect(() => assertDefectReopenable("CONFIRMED")).not.toThrow();
    expect(() => assertDefectReopenable("REPORTED")).toThrow(DomainRuleError);
  });

  it("closes only a confirmed case", () => {
    expect(() => assertDefectCloseable("CONFIRMED")).not.toThrow();
    expect(() => assertDefectCloseable("RESOLVED")).toThrow(DomainRuleError);
  });

  it("escalates anything that is not already closed", () => {
    expect(() => assertDefectEscalatable("REPORTED")).not.toThrow();
    expect(() => assertDefectEscalatable("RESOLVED")).not.toThrow();
    expect(() => assertDefectEscalatable("CLOSED")).toThrow(DomainRuleError);
  });
});

describe("summariseDefects", () => {
  it("counts each status and the outstanding total", () => {
    const defects: { status: DefectStatus }[] = [
      { status: "REPORTED" },
      { status: "ACKNOWLEDGED" },
      { status: "IN_PROGRESS" },
      { status: "RESOLVED" },
      { status: "CONFIRMED" },
      { status: "REOPENED" },
      { status: "ESCALATED" },
      { status: "CLOSED" },
    ];
    expect(summariseDefects(defects)).toEqual({
      total: 8,
      reported: 1,
      acknowledged: 1,
      inProgress: 1,
      resolved: 1,
      confirmed: 1,
      reopened: 1,
      escalated: 1,
      closed: 1,
      outstanding: 6,
    });
  });

  it("reports an empty list cleanly", () => {
    expect(summariseDefects([])).toEqual({
      total: 0,
      reported: 0,
      acknowledged: 0,
      inProgress: 0,
      resolved: 0,
      confirmed: 0,
      reopened: 0,
      escalated: 0,
      closed: 0,
      outstanding: 0,
    });
  });
});
