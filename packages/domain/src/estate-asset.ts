import { DomainRuleError } from "./errors";

/**
 * Estate assets: the shared, communal parts of a development — the estate road,
 * the gate house, the borehole, the perimeter fence, the communal generator —
 * that are not any one household's private unit.
 *
 * They are kept apart from a private unit on purpose: responsibility for a
 * shared asset can pass from the developer to a residents' association or a
 * managing agent at management transfer, whereas a private unit stays with its
 * owner. The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const ESTATE_ASSET_CATEGORIES = [
  "AMENITY",
  "UTILITY",
  "ROAD",
  "LANDSCAPE",
  "SECURITY",
  "COMMUNAL_BUILDING",
  "DRAINAGE",
  "OTHER",
] as const;
export type EstateAssetCategory = (typeof ESTATE_ASSET_CATEGORIES)[number];

export function isEstateAssetCategory(value: string): value is EstateAssetCategory {
  return (ESTATE_ASSET_CATEGORIES as readonly string[]).includes(value);
}

export const ESTATE_ASSET_STATUSES = ["PLANNED", "ACTIVE", "MAINTENANCE", "RETIRED"] as const;
export type EstateAssetStatus = (typeof ESTATE_ASSET_STATUSES)[number];

export function isEstateAssetStatus(value: string): value is EstateAssetStatus {
  return (ESTATE_ASSET_STATUSES as readonly string[]).includes(value);
}

/** An asset in service is operational; a retired one is out of service. */
export function isEstateAssetOperational(status: EstateAssetStatus): boolean {
  return status === "ACTIVE" || status === "MAINTENANCE";
}

/**
 * Whether an estate holding is a shared asset rather than a private unit.
 *
 * A private unit belongs to one household and carries a `unitId`; a shared
 * asset is held in common and never belongs to a single unit. This is the single
 * test the rest of the platform uses to tell the two apart.
 */
export function isSharedEstateAsset(holding: { unitId?: string | null }): boolean {
  return holding.unitId === null || holding.unitId === undefined;
}

export interface EstateAssetDetails {
  name: string;
}

/** A shared asset reads as a line on a register, so it needs a name. */
export function assertEstateAssetDetails(details: EstateAssetDetails): void {
  if (details.name.trim().length === 0) {
    throw new DomainRuleError("A shared estate asset needs a name.");
  }
}
