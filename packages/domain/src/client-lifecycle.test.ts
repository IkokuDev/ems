import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  CLIENT_LIFECYCLE_STAGES,
  assertClientStageTransition,
  canTransitionClientStage,
  isClientLifecycleStage,
  isTerminalClientLifecycleStage,
} from "./client-lifecycle";

describe("client lifecycle vocabulary", () => {
  it("recognises every declared stage", () => {
    for (const stage of CLIENT_LIFECYCLE_STAGES) {
      expect(isClientLifecycleStage(stage)).toBe(true);
    }
  });

  it("rejects an unknown stage", () => {
    expect(isClientLifecycleStage("PROSPECT")).toBe(false);
    expect(isClientLifecycleStage("")).toBe(false);
  });

  it("marks only CLOSED and CANCELLED as terminal", () => {
    expect(isTerminalClientLifecycleStage("CLOSED")).toBe(true);
    expect(isTerminalClientLifecycleStage("CANCELLED")).toBe(true);
    expect(isTerminalClientLifecycleStage("ACTIVE_OWNER")).toBe(false);
  });
});

describe("client lifecycle transitions", () => {
  it("walks the delivery journey forward", () => {
    expect(canTransitionClientStage("LEAD", "QUALIFIED")).toBe(true);
    expect(canTransitionClientStage("RESERVED", "ALLOCATED")).toBe(true);
    expect(canTransitionClientStage("CONTRACT_PENDING", "CONTRACTED")).toBe(true);
    expect(canTransitionClientStage("CONTRACTED", "IN_PROGRESS")).toBe(true);
    expect(canTransitionClientStage("IN_PROGRESS", "READY_FOR_INSPECTION")).toBe(true);
    expect(canTransitionClientStage("READY_FOR_HANDOVER", "HANDED_OVER")).toBe(true);
    expect(canTransitionClientStage("DEFECTS_PERIOD", "ACTIVE_OWNER")).toBe(true);
    expect(canTransitionClientStage("ACTIVE_OWNER", "RESIDENT")).toBe(true);
  });

  it("allows an active relationship to be cancelled", () => {
    expect(canTransitionClientStage("LEAD", "CANCELLED")).toBe(true);
    expect(canTransitionClientStage("CONTRACTED", "CANCELLED")).toBe(true);
    expect(canTransitionClientStage("READY_FOR_HANDOVER", "CANCELLED")).toBe(true);
  });

  it("lets inspection and handover step back to site", () => {
    expect(canTransitionClientStage("INSPECTION_IN_PROGRESS", "IN_PROGRESS")).toBe(true);
  });

  it("never leaves a terminal stage", () => {
    expect(canTransitionClientStage("CLOSED", "ACTIVE_OWNER")).toBe(false);
    expect(canTransitionClientStage("CANCELLED", "LEAD")).toBe(false);
  });

  it("refuses a jump backwards along the delivery chain", () => {
    expect(canTransitionClientStage("CONTRACTED", "LEAD")).toBe(false);
    expect(canTransitionClientStage("HANDED_OVER", "IN_PROGRESS")).toBe(false);
  });
});

describe("assertClientStageTransition", () => {
  it("accepts a permitted move", () => {
    expect(() => assertClientStageTransition("LEAD", "QUALIFIED")).not.toThrow();
  });

  it("rejects an unknown stage", () => {
    expect(() => assertClientStageTransition("LEAD", "NOPE")).toThrow(DomainRuleError);
    expect(() => assertClientStageTransition("NOPE", "LEAD")).toThrow(DomainRuleError);
  });

  it("rejects a no-op change", () => {
    expect(() => assertClientStageTransition("LEAD", "LEAD")).toThrow(DomainRuleError);
  });

  it("rejects a disallowed move", () => {
    expect(() => assertClientStageTransition("LEAD", "CONTRACTED")).toThrow(DomainRuleError);
  });
});
