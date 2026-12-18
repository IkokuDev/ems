import {
  MEMBERSHIP_ROLES,
  PROJECT_HEALTHS,
  PROJECT_ROLES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
} from "@ems/domain";
import type { ProjectInput } from "@/lib/api";

/**
 * FormData readers for the live-mode forms.
 *
 * HTML forms submit strings, while the API expects numbers, ISO dates, and
 * explicit nulls for cleared fields. These helpers do that translation in one
 * place so every action sends the same shape. The enum vocabularies come from
 * the domain package, so a value the API would reject can never be posted.
 */

export function requiredText(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

export function optionalText(formData: FormData, name: string): string | null {
  const value = requiredText(formData, name);
  return value === "" ? null : value;
}

export function optionalNumber(formData: FormData, name: string): number | null {
  const value = requiredText(formData, name);
  if (value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** A `date` input submits `YYYY-MM-DD`, which is stored as UTC midnight. */
export function optionalDate(formData: FormData, name: string): string | null {
  const value = requiredText(formData, name);
  return value === "" ? null : new Date(`${value}T00:00:00.000Z`).toISOString();
}

/** Read one of a fixed set of enum values, falling back when absent. */
export function enumValue<T extends string>(
  formData: FormData,
  name: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = requiredText(formData, name);
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function checkboxValue(formData: FormData, name: string): boolean {
  const value = formData.get(name);
  return value === "on" || value === "true";
}

/* ------------------------------------------------------------------ */
/* Per-form readers                                                    */
/* ------------------------------------------------------------------ */

export function readProjectInput(formData: FormData): ProjectInput {
  return {
    name: requiredText(formData, "name"),
    code: optionalText(formData, "code"),
    type: enumValue(formData, "type", PROJECT_TYPES, "RESIDENTIAL"),
    status: enumValue(formData, "status", PROJECT_STATUSES, "PLANNING"),
    health: enumValue(formData, "health", PROJECT_HEALTHS, "ON_TRACK"),
    description: optionalText(formData, "description"),
    addressLine: optionalText(formData, "addressLine"),
    city: optionalText(formData, "city"),
    region: optionalText(formData, "region"),
    country: optionalText(formData, "country"),
    latitude: optionalNumber(formData, "latitude"),
    longitude: optionalNumber(formData, "longitude"),
    budgetAmount: optionalNumber(formData, "budgetAmount"),
    currency: (requiredText(formData, "currency") || "NGN").toUpperCase(),
    startDate: optionalDate(formData, "startDate"),
    targetCompletionDate: optionalDate(formData, "targetCompletionDate"),
    actualCompletionDate: optionalDate(formData, "actualCompletionDate"),
    managerUserId: optionalText(formData, "managerUserId"),
  };
}

export function readProjectTeamInput(formData: FormData) {
  return {
    userId: requiredText(formData, "userId"),
    projectRole: enumValue(formData, "projectRole", PROJECT_ROLES, "PROJECT_MANAGER"),
    isPrimary: checkboxValue(formData, "isPrimary"),
  };
}

export function readInvitationInput(formData: FormData) {
  return {
    email: requiredText(formData, "email"),
    role: enumValue(formData, "role", MEMBERSHIP_ROLES, "MEMBER"),
  };
}

export function readMemberInput(formData: FormData) {
  return {
    role: enumValue(formData, "role", MEMBERSHIP_ROLES, "MEMBER"),
    jobTitle: optionalText(formData, "jobTitle"),
  };
}

export function readOrganisationInput(formData: FormData) {
  return {
    name: requiredText(formData, "name"),
    description: optionalText(formData, "description"),
    website: optionalText(formData, "website"),
    city: optionalText(formData, "city"),
    region: optionalText(formData, "region"),
    country: optionalText(formData, "country"),
    currency: (requiredText(formData, "currency") || "NGN").toUpperCase(),
    timezone: requiredText(formData, "timezone") || "UTC",
  };
}
