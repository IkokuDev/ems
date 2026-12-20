import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertSnagConfirmable,
  assertSnagDetails,
  assertSnagReopenable,
  assertSnagResolvable,
  assertSnagTransition,
  canTransitionSnag,
  isSnagOpen,
  isSnagStatus,
  summariseSnags,
} from "./snag";
import type { SnagStatus } from "./snag";

describe("isSnagStatus", () => {
  it("recognises the statuses the platform stores", () => {
    expect(isSnagStatus("OPEN")).toBe(true);
    expect(isSnagStatus("CONFIRMED")).toBe(true);
    expect(isSnagStatus("CLOSED")).toBe(false);
  });
});

describe("isSnagOpen", () => {
  it("treats an open or reopened snag as outstanding", () => {
    expect(isSnagOpen("OPEN")).toBe(true);
    expect(isSnagOpen("REOPENED")).toBe(true);
    expect(isSnagOpen("RESOLVED")).toBe(false);
    expect(isSnagOpen("CONFIRMED")).toBe(false);
  });
});

describe("snag transitions", () => {
  it("allows the moves a snag's life takes", () => {
    expect(canTransitionSnag("OPEN", "RESOLVED")).toBe(true);
    expect(canTransitionSnag("RESOLVED", "CONFIRMED")).toBe(true);
    expect(canTransitionSnag("RESOLVED", "REOPENED")).toBe(true);
    expect(canTransitionSnag("CONFIRMED", "REOPENED")).toBe(true);
    expect(canTransitionSnag("REOPENED", "RESOLVED")).toBe(true);
  });

  it("refuses a move that would skip the work", () => {
    expect(canTransitionSnag("OPEN", "CONFIRMED")).toBe(false);
    expect(() => assertSnagTransition("OPEN", "CONFIRMED")).toThrow(DomainRuleError);
    expect(() => assertSnagTransition("CONFIRMED", "RESOLVED")).toThrow(DomainRuleError);
  });
});

describe("assertSnagDetails", () => {
  it("accepts a titled snag", () => {
    expect(() => assertSnagDetails({ title: "Cracked tile" })).not.toThrow();
  });

  it("rejects a blank title", () => {
    expect(() => assertSnagDetails({ title: "  " })).toThrow(DomainRuleError);
  });
});

describe("snag step guards", () => {
  it("resolves only an outstanding snag", () => {
    expect(() => assertSnagResolvable("OPEN")).not.toThrow();
    expect(() => assertSnagResolvable("REOPENED")).not.toThrow();
    expect(() => assertSnagResolvable("RESOLVED")).toThrow(DomainRuleError);
  });

  it("confirms only a resolved snag", () => {
    expect(() => assertSnagConfirmable("RESOLVED")).not.toThrow();
    expect(() => assertSnagConfirmable("OPEN")).toThrow(DomainRuleError);
  });

  it("reopens only a resolved or confirmed snag", () => {
    expect(() => assertSnagReopenable("RESOLVED")).not.toThrow();
    expect(() => assertSnagReopenable("CONFIRMED")).not.toThrow();
    expect(() => assertSnagReopenable("OPEN")).toThrow(DomainRuleError);
  });
});

describe("summariseSnags", () => {
  it("counts each status and the outstanding total", () => {
    const snags: { status: SnagStatus }[] = [
      { status: "OPEN" },
      { status: "RESOLVED" },
      { status: "CONFIRMED" },
      { status: "REOPENED" },
    ];
    expect(summariseSnags(snags)).toEqual({
      total: 4,
      open: 1,
      resolved: 1,
      confirmed: 1,
      reopened: 1,
      outstanding: 2,
    });
  });

  it("reports an empty list cleanly", () => {
    expect(summariseSnags([])).toEqual({
      total: 0,
      open: 0,
      resolved: 0,
      confirmed: 0,
      reopened: 0,
      outstanding: 0,
    });
  });
});
