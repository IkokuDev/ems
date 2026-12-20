import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  MIN_STAKEHOLDER_NAME_LENGTH,
  assertStakeholderDetails,
  isOccupancyStatus,
  isStakeholderRelationship,
  normaliseStakeholderName,
  stakeholderHasPortalAccess,
} from "./stakeholder";

describe("isStakeholderRelationship", () => {
  it("recognises a known relationship", () => {
    expect(isStakeholderRelationship("HOMEOWNER")).toBe(true);
    expect(isStakeholderRelationship("OFF_PLAN_BUYER")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isStakeholderRelationship("TENANT")).toBe(false);
    expect(isStakeholderRelationship("")).toBe(false);
  });
});

describe("assertStakeholderDetails", () => {
  it("accepts a usable name, email, and relationship", () => {
    expect(() =>
      assertStakeholderDetails({
        name: "Ada Lovelace",
        email: "ada@example.com",
        relationship: "HOMEOWNER",
      }),
    ).not.toThrow();
  });

  it("rejects a name shorter than the minimum", () => {
    expect(() =>
      assertStakeholderDetails({
        name: "A",
        email: "a@example.com",
        relationship: "HOMEOWNER",
      }),
    ).toThrow(DomainRuleError);
  });

  it("treats a whitespace-only name as blank", () => {
    expect(() =>
      assertStakeholderDetails({
        name: " ".repeat(MIN_STAKEHOLDER_NAME_LENGTH + 1),
        email: "a@example.com",
        relationship: "HOMEOWNER",
      }),
    ).toThrow(DomainRuleError);
  });

  it("rejects an email without an @ sign", () => {
    expect(() =>
      assertStakeholderDetails({
        name: "Ada Lovelace",
        email: "ada.example.com",
        relationship: "HOMEOWNER",
      }),
    ).toThrow(DomainRuleError);
  });

  it("rejects an unknown relationship", () => {
    expect(() =>
      assertStakeholderDetails({
        name: "Ada Lovelace",
        email: "ada@example.com",
        // @ts-expect-error deliberately outside the union
        relationship: "TENANT",
      }),
    ).toThrow(DomainRuleError);
  });
});

describe("isOccupancyStatus", () => {
  it("recognises the residency states the platform records", () => {
    expect(isOccupancyStatus("OWNER_OCCUPIER")).toBe(true);
    expect(isOccupancyStatus("TENANT")).toBe(true);
    expect(isOccupancyStatus("ABSENTEE_OWNER")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isOccupancyStatus("HOMEOWNER")).toBe(false);
    expect(isOccupancyStatus("")).toBe(false);
  });
});

describe("stakeholderHasPortalAccess", () => {
  it("is true only when a user is linked and access was stamped", () => {
    expect(stakeholderHasPortalAccess({ userId: "u1", accessGrantedAt: new Date() })).toBe(true);
  });

  it("is false when either half of the grant is missing", () => {
    expect(stakeholderHasPortalAccess({ userId: "u1", accessGrantedAt: null })).toBe(false);
    expect(stakeholderHasPortalAccess({ userId: null, accessGrantedAt: new Date() })).toBe(false);
    expect(stakeholderHasPortalAccess({ userId: null, accessGrantedAt: null })).toBe(false);
  });
});

describe("normaliseStakeholderName", () => {
  it("trims and collapses internal whitespace", () => {
    expect(normaliseStakeholderName("  Ada   Lovelace ")).toBe("Ada Lovelace");
  });
});
