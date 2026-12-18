import { DomainRuleError } from "./errors";

/**
 * Delivery structure rules: the vocabularies the API validates against, plus
 * the invariants a unit or asset must satisfy before it is stored.
 *
 * These lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 * They live here as well because the web application needs the same
 * vocabularies and cannot import the Prisma client.
 */

export const PHASE_STATUSES = [
  "PLANNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
] as const;
export type PhaseStatus = (typeof PHASE_STATUSES)[number];

export const BUILDING_STATUSES = [
  "PLANNED",
  "UNDER_CONSTRUCTION",
  "COMPLETED",
  "ON_HOLD",
] as const;
export type BuildingStatus = (typeof BUILDING_STATUSES)[number];

export const UNIT_TYPES = [
  "APARTMENT",
  "DUPLEX",
  "TERRACE",
  "DETACHED",
  "BUNGALOW",
  "OFFICE",
  "SHOP",
  "WAREHOUSE",
  "PLOT",
  "OTHER",
] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const UNIT_STATUSES = [
  "AVAILABLE",
  "RESERVED",
  "SOLD",
  "HANDED_OVER",
  "NOT_FOR_SALE",
] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

export const ASSET_CATEGORIES = [
  "STRUCTURE",
  "MECHANICAL",
  "ELECTRICAL",
  "PLUMBING",
  "FINISHES",
  "EQUIPMENT",
  "INFRASTRUCTURE",
  "LANDSCAPE",
  "OTHER",
] as const;
export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const ASSET_STATUSES = [
  "PLANNED",
  "PROCURED",
  "INSTALLED",
  "OPERATIONAL",
  "MAINTENANCE",
  "DECOMMISSIONED",
] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export interface UnitDetails {
  bedrooms?: number | null;
  bathrooms?: number | null;
  floorArea?: number | null;
  priceAmount?: number | null;
}

/** Room counts and areas cannot be negative; a floor area of zero is meaningless. */
export function assertUnitDetails(details: UnitDetails): void {
  const { bedrooms, bathrooms, floorArea, priceAmount } = details;

  if (bedrooms !== null && bedrooms !== undefined && bedrooms < 0) {
    throw new DomainRuleError("A unit cannot have a negative number of bedrooms.");
  }

  if (bathrooms !== null && bathrooms !== undefined && bathrooms < 0) {
    throw new DomainRuleError("A unit cannot have a negative number of bathrooms.");
  }

  if (floorArea !== null && floorArea !== undefined && floorArea <= 0) {
    throw new DomainRuleError("A unit's floor area must be greater than zero.");
  }

  if (priceAmount !== null && priceAmount !== undefined && priceAmount < 0) {
    throw new DomainRuleError("A unit's price cannot be negative.");
  }
}

export interface AssetDetails {
  quantity?: number | null;
  valueAmount?: number | null;
}

/** An asset is tracked in whole units and cannot carry a negative value. */
export function assertAssetDetails(details: AssetDetails): void {
  const { quantity, valueAmount } = details;

  if (quantity !== null && quantity !== undefined && quantity < 1) {
    throw new DomainRuleError("An asset must have a quantity of at least one.");
  }

  if (valueAmount !== null && valueAmount !== undefined && valueAmount < 0) {
    throw new DomainRuleError("An asset's value cannot be negative.");
  }
}
