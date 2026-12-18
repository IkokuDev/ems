import type { Organisation } from "./types";

/**
 * The fictional organisation that owns every record in the demo dataset.
 * This is the tenant boundary described in ADR 0002 — nothing in the
 * presentation experience crosses it.
 */
export const demoOrganisation: Organisation = {
  id: "org_riverside",
  name: "Riverside Estates Development Ltd",
  shortName: "Riverside Estates",
  tagline: "Structured delivery for residential and mixed-use developments.",
  headquarters: "Victoria Island, Lagos, Nigeria",
  foundedYear: 2009,
  staffCount: 148,
  activeProjectCount: 4,
};
