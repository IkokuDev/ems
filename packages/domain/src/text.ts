/**
 * Small, dependency-free text normalisers shared by organisations, projects,
 * invitations, and user accounts.
 */

/** Longest slug any route or URL segment accepts. */
export const MAX_SLUG_LENGTH = 60;

/**
 * Convert a human label into a URL-safe slug.
 *
 * `slugify("Marine Drive Estate (Phase 2)")` → `"marine-drive-estate-phase-2"`.
 * Returns an empty string when the input has no usable characters; callers
 * decide whether that is an error.
 */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");
}

/**
 * Normalise an email address for storage and comparison. Addresses are stored
 * lower-cased and trimmed so that invitations, memberships, and sign-in cannot
 * disagree about who someone is.
 */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Trim and collapse whitespace; returns `null` for blank input. */
export function normaliseOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length === 0 ? null : trimmed;
}
