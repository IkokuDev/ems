import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import { assertSiteUpdateDetails } from "./site-update";

describe("assertSiteUpdateDetails", () => {
  it("accepts a note with no optional details", () => {
    expect(() => assertSiteUpdateDetails({})).not.toThrow();
  });

  it("accepts a fully populated note", () => {
    expect(() =>
      assertSiteUpdateDetails({
        progressPercent: 40,
        workforceOnSite: 24,
        latitude: 6.4281,
        longitude: 3.4219,
      }),
    ).not.toThrow();
  });

  it("rejects a progress figure below zero", () => {
    expect(() => assertSiteUpdateDetails({ progressPercent: -1 })).toThrow(DomainRuleError);
  });

  it("rejects a progress figure above one hundred", () => {
    expect(() => assertSiteUpdateDetails({ progressPercent: 101 })).toThrow(DomainRuleError);
  });

  it("rejects a negative workforce", () => {
    expect(() => assertSiteUpdateDetails({ workforceOnSite: -5 })).toThrow(DomainRuleError);
  });

  it("rejects a location with only a latitude", () => {
    expect(() => assertSiteUpdateDetails({ latitude: 6.5 })).toThrow(DomainRuleError);
  });

  it("rejects a location with only a longitude", () => {
    expect(() => assertSiteUpdateDetails({ longitude: 3.4 })).toThrow(DomainRuleError);
  });

  it("rejects a latitude outside its range", () => {
    expect(() => assertSiteUpdateDetails({ latitude: 91, longitude: 0 })).toThrow(DomainRuleError);
  });

  it("rejects a longitude outside its range", () => {
    expect(() => assertSiteUpdateDetails({ latitude: 0, longitude: 181 })).toThrow(DomainRuleError);
  });

  it("treats an explicit null pair as no location", () => {
    expect(() => assertSiteUpdateDetails({ latitude: null, longitude: null })).not.toThrow();
  });
});
