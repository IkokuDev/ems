import { DomainRuleError } from "./errors";

/**
 * Site-update rules: the vocabulary for the weather recorded on a progress
 * note, plus the invariants a note must satisfy before it is stored.
 *
 * The weather list mirrors the Prisma enum in `packages/db/prisma/schema.prisma`.
 * It lives here as well because the web application needs the same vocabulary
 * and cannot import the Prisma client.
 */

export const WEATHER_CONDITIONS = [
  "CLEAR",
  "CLOUDY",
  "RAIN",
  "HEAVY_RAIN",
  "WIND",
  "HEAT",
  "OTHER",
] as const;
export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number];

export interface SiteUpdateDetails {
  progressPercent?: number | null;
  workforceOnSite?: number | null;
  latitude?: number | null;
  longitude?: number | null;
}

/**
 * A note's progress figure is a share of the project, its workforce is a
 * headcount, and its location is all-or-nothing — the same coordinate rule a
 * project follows, so a site is either pinned to a point or not at all.
 */
export function assertSiteUpdateDetails(details: SiteUpdateDetails): void {
  const { progressPercent, workforceOnSite, latitude, longitude } = details;

  if (progressPercent !== null && progressPercent !== undefined) {
    if (progressPercent < 0 || progressPercent > 100) {
      throw new DomainRuleError("A site update's progress must be between 0 and 100 percent.");
    }
  }

  if (workforceOnSite !== null && workforceOnSite !== undefined) {
    if (workforceOnSite < 0) {
      throw new DomainRuleError("The workforce on site cannot be negative.");
    }
  }

  const hasLatitude = latitude !== null && latitude !== undefined;
  const hasLongitude = longitude !== null && longitude !== undefined;

  if (hasLatitude !== hasLongitude) {
    throw new DomainRuleError("A site update's location needs both a latitude and a longitude.");
  }

  if (hasLatitude && (latitude < -90 || latitude > 90)) {
    throw new DomainRuleError("Latitude must be between -90 and 90.");
  }

  if (hasLongitude && (longitude < -180 || longitude > 180)) {
    throw new DomainRuleError("Longitude must be between -180 and 180.");
  }
}
