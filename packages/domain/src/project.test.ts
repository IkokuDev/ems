import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertProjectCoordinates,
  assertProjectSchedule,
  isProjectOpen,
  projectSlug,
} from "./project";

describe("projectSlug", () => {
  it("derives a slug from the name", () => {
    expect(projectSlug("Marine Drive Estate Phase 2")).toBe("marine-drive-estate-phase-2");
  });

  it("rejects a name with no usable characters", () => {
    expect(() => projectSlug("!!!")).toThrow(DomainRuleError);
  });
});

describe("project schedule", () => {
  const start = new Date("2026-01-01T00:00:00.000Z");

  it("accepts an empty schedule", () => {
    expect(() => assertProjectSchedule({})).not.toThrow();
  });

  it("rejects a target completion before the start", () => {
    expect(() =>
      assertProjectSchedule({ startDate: start, targetCompletionDate: new Date("2025-12-01") }),
    ).toThrow(DomainRuleError);
  });

  it("rejects an actual completion before the start", () => {
    expect(() =>
      assertProjectSchedule({ startDate: start, actualCompletionDate: new Date("2025-12-01") }),
    ).toThrow(DomainRuleError);
  });

  it("accepts a forward schedule", () => {
    expect(() =>
      assertProjectSchedule({
        startDate: start,
        targetCompletionDate: new Date("2027-01-01"),
        actualCompletionDate: new Date("2026-12-20"),
      }),
    ).not.toThrow();
  });
});

describe("project coordinates", () => {
  it("accepts a complete in-range point", () => {
    expect(() => assertProjectCoordinates({ latitude: 6.45, longitude: 3.39 })).not.toThrow();
  });

  it("accepts an absent point", () => {
    expect(() => assertProjectCoordinates({})).not.toThrow();
    expect(() => assertProjectCoordinates({ latitude: null, longitude: null })).not.toThrow();
  });

  it("requires both or neither coordinate", () => {
    expect(() => assertProjectCoordinates({ latitude: 6.45 })).toThrow(DomainRuleError);
    expect(() => assertProjectCoordinates({ longitude: 3.39 })).toThrow(DomainRuleError);
  });

  it("rejects out-of-range values", () => {
    expect(() => assertProjectCoordinates({ latitude: 91, longitude: 3.39 })).toThrow(
      DomainRuleError,
    );
    expect(() => assertProjectCoordinates({ latitude: 6.45, longitude: 181 })).toThrow(
      DomainRuleError,
    );
  });
});

describe("isProjectOpen", () => {
  it("treats completed and cancelled as closed", () => {
    expect(isProjectOpen("COMPLETED")).toBe(false);
    expect(isProjectOpen("CANCELLED")).toBe(false);
    expect(isProjectOpen("ACTIVE")).toBe(true);
    expect(isProjectOpen("ON_HOLD")).toBe(true);
  });
});
