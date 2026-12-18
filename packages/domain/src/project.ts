import { DomainRuleError } from "./errors";
import { slugify } from "./text";

/**
 * Project rules: the vocabularies the API validates against, plus the
 * invariants a project must satisfy before it is stored.
 *
 * These lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 * They live here as well because the web application needs the same
 * vocabularies and cannot import the Prisma client.
 */

export const PROJECT_TYPES = [
  "RESIDENTIAL",
  "COMMERCIAL",
  "MIXED_USE",
  "INDUSTRIAL",
  "LOGISTICS",
  "RETAIL",
  "HOSPITALITY",
  "CIVIC",
] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const PROJECT_STATUSES = [
  "PLANNING",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_HEALTHS = ["ON_TRACK", "AT_RISK", "DELAYED", "CRITICAL"] as const;
export type ProjectHealth = (typeof PROJECT_HEALTHS)[number];

export const PROJECT_ROLES = [
  "PROJECT_MANAGER",
  "DESIGN_LEAD",
  "SITE_SUPERVISOR",
  "QUANTITY_SURVEYOR",
  "FINANCE",
  "SALES",
  "CLIENT_STAKEHOLDER",
  "CONSULTANT",
] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

/** Statuses that are closed for delivery purposes. */
export const TERMINAL_PROJECT_STATUSES: readonly ProjectStatus[] = ["COMPLETED", "CANCELLED"];

export interface ProjectSchedule {
  startDate?: Date | null;
  targetCompletionDate?: Date | null;
  actualCompletionDate?: Date | null;
}

export interface ProjectCoordinates {
  latitude?: number | null;
  longitude?: number | null;
}

/** A project slug must be derivable from its name and unique inside its tenant. */
export function projectSlug(name: string): string {
  const slug = slugify(name);

  if (slug.length === 0) {
    throw new DomainRuleError("A project name must contain at least one letter or digit.");
  }

  return slug;
}

export function assertProjectSchedule(schedule: ProjectSchedule): void {
  const { startDate, targetCompletionDate, actualCompletionDate } = schedule;

  if (startDate && targetCompletionDate && targetCompletionDate < startDate) {
    throw new DomainRuleError("The target completion date cannot be before the start date.");
  }

  if (startDate && actualCompletionDate && actualCompletionDate < startDate) {
    throw new DomainRuleError("The actual completion date cannot be before the start date.");
  }
}

/** Latitude and longitude are all-or-nothing: a project has a point or none. */
export function assertProjectCoordinates(coordinates: ProjectCoordinates): void {
  const hasLatitude = coordinates.latitude !== null && coordinates.latitude !== undefined;
  const hasLongitude = coordinates.longitude !== null && coordinates.longitude !== undefined;

  if (hasLatitude !== hasLongitude) {
    throw new DomainRuleError("A project location needs both a latitude and a longitude.");
  }

  if (hasLatitude && (coordinates.latitude! < -90 || coordinates.latitude! > 90)) {
    throw new DomainRuleError("Latitude must be between -90 and 90.");
  }

  if (hasLongitude && (coordinates.longitude! < -180 || coordinates.longitude! > 180)) {
    throw new DomainRuleError("Longitude must be between -180 and 180.");
  }
}

/** Whether a project is still being delivered. */
export function isProjectOpen(status: ProjectStatus): boolean {
  return !TERMINAL_PROJECT_STATUSES.includes(status);
}
