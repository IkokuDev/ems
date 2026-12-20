import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertEstateAssetDetails,
  isEstateAssetCategory,
  isEstateAssetOperational,
  isEstateAssetStatus,
  isSharedEstateAsset,
} from "./estate-asset";

describe("estate asset vocabulary", () => {
  it("recognises the categories and statuses the platform stores", () => {
    expect(isEstateAssetCategory("ROAD")).toBe(true);
    expect(isEstateAssetCategory("UTILITY")).toBe(true);
    expect(isEstateAssetCategory("UNIT")).toBe(false);
    expect(isEstateAssetStatus("ACTIVE")).toBe(true);
    expect(isEstateAssetStatus("MAINTENANCE")).toBe(true);
    expect(isEstateAssetStatus("BROKEN")).toBe(false);
  });
});

describe("isEstateAssetOperational", () => {
  it("treats an in-service or maintained asset as operational", () => {
    expect(isEstateAssetOperational("ACTIVE")).toBe(true);
    expect(isEstateAssetOperational("MAINTENANCE")).toBe(true);
    expect(isEstateAssetOperational("PLANNED")).toBe(false);
    expect(isEstateAssetOperational("RETIRED")).toBe(false);
  });
});

describe("isSharedEstateAsset", () => {
  it("treats an asset with no unit as shared and one with a unit as private", () => {
    expect(isSharedEstateAsset({ unitId: null })).toBe(true);
    expect(isSharedEstateAsset({ unitId: undefined })).toBe(true);
    expect(isSharedEstateAsset({})).toBe(true);
    expect(isSharedEstateAsset({ unitId: "unit_1" })).toBe(false);
  });
});

describe("assertEstateAssetDetails", () => {
  it("accepts a named asset", () => {
    expect(() => assertEstateAssetDetails({ name: "Perimeter fence" })).not.toThrow();
  });

  it("rejects a blank name", () => {
    expect(() => assertEstateAssetDetails({ name: "   " })).toThrow(DomainRuleError);
  });
});
