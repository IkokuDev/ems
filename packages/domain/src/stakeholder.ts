import { DomainRuleError } from "./errors";
import { normaliseEmail } from "./text";

/**
 * Stakeholder relationships: the vocabulary shared by the API and the web
 * application for what an external person or organisation is to a development.
 *
 * The list mirrors the Prisma enum in `packages/db/prisma/schema.prisma`. It
 * lives here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const STAKEHOLDER_RELATIONSHIPS = [
  "HOMEOWNER",
  "OFF_PLAN_BUYER",
  "INVESTOR",
  "CORPORATE_BUYER",
  "LANDOWNER",
  "DEVELOPMENT_PARTNER",
  "GOVERNMENT_PARTNER",
  "CONTRACTOR",
  "CONSULTANT",
  "AGENT",
  "OTHER",
] as const;

export type StakeholderRelationship = (typeof STAKEHOLDER_RELATIONSHIPS)[number];

export function isStakeholderRelationship(value: string): value is StakeholderRelationship {
  return (STAKEHOLDER_RELATIONSHIPS as readonly string[]).includes(value);
}

/**
 * How a household occupies the unit it is tied to: the resident/owner
 * relationship that estate operations need. It is optional — a stakeholder is
 * not required to declare occupancy to be recorded — and it is intentionally a
 * plain descriptive vocabulary, not a legal tenure category.
 */
export const OCCUPANCY_STATUSES = [
  "OWNER_OCCUPIER",
  "TENANT",
  "VACANT",
  "ABSENTEE_OWNER",
  "OTHER",
] as const;

export type OccupancyStatus = (typeof OCCUPANCY_STATUSES)[number];

export function isOccupancyStatus(value: string): value is OccupancyStatus {
  return (OCCUPANCY_STATUSES as readonly string[]).includes(value);
}

/** The shortest name a stakeholder record will accept. */
export const MIN_STAKEHOLDER_NAME_LENGTH = 2;

export interface StakeholderDetails {
  name: string;
  email: string;
  relationship: StakeholderRelationship;
}

/**
 * A stakeholder must be identifiable and reachable: a usable name and a
 * normalised email address. The check runs after trimming so blank input never
 * reaches the database.
 */
export function assertStakeholderDetails(details: StakeholderDetails): void {
  if (details.name.trim().length < MIN_STAKEHOLDER_NAME_LENGTH) {
    throw new DomainRuleError("A stakeholder needs a name of at least two characters.");
  }

  if (!normaliseEmail(details.email).includes("@")) {
    throw new DomainRuleError("A stakeholder needs a valid email address.");
  }

  if (!isStakeholderRelationship(details.relationship)) {
    throw new DomainRuleError("That is not a stakeholder relationship the platform recognises.");
  }
}

/**
 * Whether a stakeholder record grants portal access. Access is granted
 * explicitly: the relationship exists on its own, and access is only granted
 * once the person has a user account linked to the record and the grant has
 * been stamped.
 */
export function stakeholderHasPortalAccess(stakeholder: {
  userId: string | null;
  accessGrantedAt: Date | null;
}): boolean {
  return stakeholder.userId !== null && stakeholder.accessGrantedAt !== null;
}

/**
 * Normalise the free-text parts of a stakeholder record so two spellings of the
 * same relationship never sit side by side.
 */
export function normaliseStakeholderName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}
