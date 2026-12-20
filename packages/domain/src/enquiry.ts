import { DomainRuleError } from "./errors";

/**
 * Client enquiries: the beginning of a relationship, before the person becomes a
 * purchaser.
 *
 * An enquiry captures who is asking, what they are looking for, and who owns the
 * follow-up, so staff never lose the thread or restart the conversation from
 * zero. It is deliberately not a marketing-automation record. The lists mirror
 * the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const ENQUIRY_SOURCES = [
  "WALK_IN",
  "REFERRAL",
  "WEBSITE",
  "SOCIAL_MEDIA",
  "ADVERTISEMENT",
  "EVENT",
  "AGENT",
  "RETURNING_CLIENT",
  "CORPORATE",
  "OTHER",
] as const;
export type EnquirySource = (typeof ENQUIRY_SOURCES)[number];

export const ENQUIRY_CLIENT_TYPES = [
  "INDIVIDUAL",
  "COUPLE",
  "CORPORATE",
  "INSTITUTIONAL",
  "GOVERNMENT",
  "OTHER",
] as const;
export type EnquiryClientType = (typeof ENQUIRY_CLIENT_TYPES)[number];

export const ENQUIRY_INTENDED_USES = [
  "HOME",
  "INVESTMENT",
  "LAND",
  "BUSINESS",
  "CORPORATE",
  "CUSTOM_BUILD",
  "OTHER",
] as const;
export type EnquiryIntendedUse = (typeof ENQUIRY_INTENDED_USES)[number];

export const ENQUIRY_PROFILES = [
  "LOCAL",
  "DIASPORA",
  "CORPORATE",
  "INSTITUTIONAL",
  "OTHER",
] as const;
export type EnquiryProfile = (typeof ENQUIRY_PROFILES)[number];

export const ENQUIRY_STATUSES = [
  "NEW",
  "QUALIFYING",
  "QUALIFIED",
  "CONVERTED",
  "LOST",
  "ARCHIVED",
] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export function isEnquirySource(value: string): value is EnquirySource {
  return (ENQUIRY_SOURCES as readonly string[]).includes(value);
}

export function isEnquiryClientType(value: string): value is EnquiryClientType {
  return (ENQUIRY_CLIENT_TYPES as readonly string[]).includes(value);
}

export function isEnquiryIntendedUse(value: string): value is EnquiryIntendedUse {
  return (ENQUIRY_INTENDED_USES as readonly string[]).includes(value);
}

export function isEnquiryProfile(value: string): value is EnquiryProfile {
  return (ENQUIRY_PROFILES as readonly string[]).includes(value);
}

export function isEnquiryStatus(value: string): value is EnquiryStatus {
  return (ENQUIRY_STATUSES as readonly string[]).includes(value);
}

/** The statuses in which an enquiry is still being worked. */
export const OPEN_ENQUIRY_STATUSES: readonly EnquiryStatus[] = ["NEW", "QUALIFYING", "QUALIFIED"];

export function isEnquiryOpen(status: EnquiryStatus): boolean {
  return OPEN_ENQUIRY_STATUSES.includes(status);
}

/** Statuses an enquiry can never leave. */
export const TERMINAL_ENQUIRY_STATUSES: readonly EnquiryStatus[] = ["CONVERTED", "ARCHIVED"];

export function isTerminalEnquiryStatus(status: EnquiryStatus): boolean {
  return TERMINAL_ENQUIRY_STATUSES.includes(status);
}

/**
 * The moves an enquiry may make. The journey runs from a fresh lead to a
 * qualified prospect that either converts into a relationship or is closed as
 * lost; a lost enquiry may be picked back up if the person returns.
 */
const ENQUIRY_TRANSITIONS: Record<EnquiryStatus, readonly EnquiryStatus[]> = {
  NEW: ["QUALIFYING", "LOST", "ARCHIVED"],
  QUALIFYING: ["QUALIFIED", "LOST", "ARCHIVED"],
  QUALIFIED: ["CONVERTED", "LOST", "ARCHIVED"],
  CONVERTED: [],
  LOST: ["QUALIFYING", "ARCHIVED"],
  ARCHIVED: [],
};

export function canTransitionEnquiryStatus(from: EnquiryStatus, to: EnquiryStatus): boolean {
  return ENQUIRY_TRANSITIONS[from].includes(to);
}

/**
 * Throw unless an enquiry may move from `from` to `to`. A no-op change and an
 * unknown status are rejected with a plain-language reason, because this runs
 * behind the enquiry route and its message can reach staff.
 */
export function assertEnquiryStatusTransition(from: string, to: string): void {
  if (!isEnquiryStatus(from) || !isEnquiryStatus(to)) {
    throw new DomainRuleError("That is not an enquiry status the platform recognises.");
  }

  if (from === to) {
    throw new DomainRuleError(`The enquiry is already "${to}".`);
  }

  if (!canTransitionEnquiryStatus(from, to)) {
    throw new DomainRuleError(`An enquiry cannot move from "${from}" to "${to}".`);
  }
}

export interface EnquiryDetails {
  budgetMinAmount?: number | null;
  budgetMaxAmount?: number | null;
}

/**
 * A budget range must be a range: both ends non-negative and the maximum never
 * below the minimum. A single figure is allowed by leaving one end empty.
 */
export function assertEnquiryDetails(details: EnquiryDetails): void {
  const { budgetMinAmount, budgetMaxAmount } = details;

  if (budgetMinAmount !== undefined && budgetMinAmount !== null && budgetMinAmount < 0) {
    throw new DomainRuleError("A budget cannot be negative.");
  }

  if (budgetMaxAmount !== undefined && budgetMaxAmount !== null && budgetMaxAmount < 0) {
    throw new DomainRuleError("A budget cannot be negative.");
  }

  if (
    budgetMinAmount !== undefined &&
    budgetMinAmount !== null &&
    budgetMaxAmount !== undefined &&
    budgetMaxAmount !== null &&
    budgetMaxAmount < budgetMinAmount
  ) {
    throw new DomainRuleError("The top of the budget range cannot be below the bottom.");
  }
}

/** Only a qualified enquiry can be turned into a client relationship. */
export function assertEnquiryConvertible(status: EnquiryStatus): void {
  if (status !== "QUALIFIED") {
    throw new DomainRuleError(
      "Mark the enquiry as qualified before turning it into a client relationship.",
    );
  }
}
