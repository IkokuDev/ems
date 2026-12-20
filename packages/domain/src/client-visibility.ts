/**
 * Client visibility: whether a record may be shown to the client at all.
 *
 * Visibility is deliberately separate from status. A record can be finished and
 * still be internal — a draft, an internal note, a piece of staff reasoning —
 * and only a record explicitly marked CLIENT is ever eligible for the portal.
 * The list mirrors the Prisma `ClientVisibility` enum.
 */

export const CLIENT_VISIBILITIES = ["INTERNAL", "CLIENT"] as const;
export type ClientVisibility = (typeof CLIENT_VISIBILITIES)[number];

export function isClientVisibility(value: string): value is ClientVisibility {
  return (CLIENT_VISIBILITIES as readonly string[]).includes(value);
}
