import { DomainRuleError } from "./errors";

/**
 * Estate announcements: the notices an estate publishes to everyone who lives
 * or holds an interest in it — a utility outage, a maintenance window, a
 * security notice, an event, a fee reminder.
 *
 * An announcement is drafted and then published, and only a published notice is
 * visible to residents. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const ESTATE_ANNOUNCEMENT_CATEGORIES = [
  "GENERAL",
  "MAINTENANCE",
  "UTILITY_OUTAGE",
  "SECURITY",
  "EVENT",
  "FEE",
  "OTHER",
] as const;
export type EstateAnnouncementCategory = (typeof ESTATE_ANNOUNCEMENT_CATEGORIES)[number];

export function isEstateAnnouncementCategory(value: string): value is EstateAnnouncementCategory {
  return (ESTATE_ANNOUNCEMENT_CATEGORIES as readonly string[]).includes(value);
}

export const ESTATE_ANNOUNCEMENT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type EstateAnnouncementStatus = (typeof ESTATE_ANNOUNCEMENT_STATUSES)[number];

export function isEstateAnnouncementStatus(value: string): value is EstateAnnouncementStatus {
  return (ESTATE_ANNOUNCEMENT_STATUSES as readonly string[]).includes(value);
}

/** Only a published announcement is shown to residents. */
export function isEstateAnnouncementVisible(status: EstateAnnouncementStatus): boolean {
  return status === "PUBLISHED";
}

export interface EstateAnnouncementDetails {
  title: string;
  body: string;
}

/** An announcement needs a title and something to say. */
export function assertEstateAnnouncementDetails(details: EstateAnnouncementDetails): void {
  if (details.title.trim().length === 0) {
    throw new DomainRuleError("An estate announcement needs a title.");
  }
  if (details.body.trim().length === 0) {
    throw new DomainRuleError("An estate announcement needs a message.");
  }
}

/** Only a draft is published. */
export function assertEstateAnnouncementPublishable(status: EstateAnnouncementStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft announcement can be published.");
  }
}

/** Only a published announcement is archived. */
export function assertEstateAnnouncementArchivable(status: EstateAnnouncementStatus): void {
  if (status !== "PUBLISHED") {
    throw new DomainRuleError("Only a published announcement can be archived.");
  }
}
