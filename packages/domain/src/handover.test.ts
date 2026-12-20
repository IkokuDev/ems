import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertHandoverLabel,
  assertHandoverReadyForCompletion,
  isHandoverStatus,
  summariseHandover,
} from "./handover";
import type { HandoverItemStatus } from "./handover";

describe("isHandoverStatus", () => {
  it("recognises the statuses the platform stores", () => {
    expect(isHandoverStatus("COMPLETE")).toBe(true);
    expect(isHandoverStatus("NOT_APPLICABLE")).toBe(true);
    expect(isHandoverStatus("DONE")).toBe(false);
  });
});

describe("assertHandoverLabel", () => {
  it("accepts a non-blank label", () => {
    expect(() => assertHandoverLabel("Meter readings")).not.toThrow();
  });

  it("rejects a blank label", () => {
    expect(() => assertHandoverLabel("   ")).toThrow(DomainRuleError);
  });
});

describe("summariseHandover", () => {
  it("counts each status and derives completion", () => {
    const items: HandoverItemStatus[] = [
      { status: "COMPLETE" },
      { status: "COMPLETE" },
      { status: "IN_PROGRESS" },
      { status: "PENDING" },
    ];
    const summary = summariseHandover(items);
    expect(summary).toEqual({
      total: 4,
      complete: 2,
      inProgress: 1,
      pending: 1,
      notApplicable: 0,
      outstanding: 2,
      percentComplete: 50,
    });
  });

  it("excludes not-applicable steps from the denominator", () => {
    const items: HandoverItemStatus[] = [{ status: "COMPLETE" }, { status: "NOT_APPLICABLE" }];
    const summary = summariseHandover(items);
    expect(summary.total).toBe(2);
    expect(summary.notApplicable).toBe(1);
    expect(summary.outstanding).toBe(0);
    expect(summary.percentComplete).toBe(100);
  });

  it("reports zero percent when nothing applies", () => {
    expect(summariseHandover([{ status: "NOT_APPLICABLE" }]).percentComplete).toBe(0);
    expect(summariseHandover([]).percentComplete).toBe(0);
  });

  it("rounds the completed share to a whole number", () => {
    const items: HandoverItemStatus[] = [
      { status: "COMPLETE" },
      { status: "PENDING" },
      { status: "PENDING" },
    ];
    expect(summariseHandover(items).percentComplete).toBe(33);
  });
});

describe("assertHandoverReadyForCompletion", () => {
  it("allows completion when every applicable step is done", () => {
    const items: HandoverItemStatus[] = [{ status: "COMPLETE" }, { status: "NOT_APPLICABLE" }];
    expect(() => assertHandoverReadyForCompletion(items)).not.toThrow();
  });

  it("refuses completion while a step is still open", () => {
    const items: HandoverItemStatus[] = [{ status: "COMPLETE" }, { status: "PENDING" }];
    expect(() => assertHandoverReadyForCompletion(items)).toThrow(DomainRuleError);
  });

  it("allows completion of an empty checklist", () => {
    expect(() => assertHandoverReadyForCompletion([])).not.toThrow();
  });
});
