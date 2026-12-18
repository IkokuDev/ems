import type { PrismaClient } from "@prisma/client";

/**
 * Organisation repository.
 *
 * The organisation is the tenant boundary, so its own id is the scope: every
 * function here requires the id the caller was already authorised for.
 */

export interface OrganisationProfileInput {
  name?: string;
  description?: string | null;
  website?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  currency?: string;
  timezone?: string;
}

export function findOrganisationById(db: PrismaClient, organisationId: string) {
  return db.organisation.findFirst({
    where: { id: organisationId, deletedAt: null },
  });
}

export function findOrganisationBySlug(db: PrismaClient, slug: string) {
  return db.organisation.findFirst({
    where: { slug, deletedAt: null },
  });
}

export function updateOrganisation(
  db: PrismaClient,
  organisationId: string,
  data: OrganisationProfileInput,
) {
  return db.organisation.update({
    where: { id: organisationId },
    data,
  });
}
