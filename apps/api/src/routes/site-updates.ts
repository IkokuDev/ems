import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createSiteUpdate,
  findOwnedProjectId,
  findOwnedSiteUpdate,
  listSiteUpdates,
  recordAuditEvent,
  softDeleteSiteUpdate,
  updateSiteUpdate,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  WEATHER_CONDITIONS,
  assertSiteUpdateDetails,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface SiteUpdateRoutesOptions {
  env: ServerEnv;
}

/**
 * Site-update routes.
 *
 * A progress note filed from site against a project: what was done, the day's
 * weather and workforce, an optional progress figure, and whether the note may
 * be shown to the client. Notes are scoped through the owning project's
 * organisation exactly as tasks and milestones are, so a note in another tenant
 * can never be reached even if its opaque id is known.
 *
 * The catalogue has no separate permission for changing a note, so viewing uses
 * `site_update:read` and every write uses `site_update:create`.
 */

const optionalWholeNumber = () =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().int().optional(),
  );

/** A percentage that may be cleared; bounds are a domain rule, not a schema
 * rule, so an out-of-range value returns 422 rather than 400. */
const nullablePercent = () =>
  z.preprocess(
    (value) => (value === "" ? null : value),
    z.coerce.number().int().nullable().optional(),
  );

/** A coordinate that may be cleared; range is a domain rule. */
const nullableCoordinate = () =>
  z.preprocess((value) => (value === "" ? null : value), z.coerce.number().nullable().optional());

const siteUpdateFields = {
  updateDate: z.coerce.date(),
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(1).max(4000),
  weather: z.enum(WEATHER_CONDITIONS),
  workforceOnSite: optionalWholeNumber(),
  progressPercent: nullablePercent(),
  sharedWithClient: z.boolean().optional(),
  latitude: nullableCoordinate(),
  longitude: nullableCoordinate(),
};

const createSiteUpdateSchema = z.object({
  ...siteUpdateFields,
  weather: siteUpdateFields.weather.default("CLEAR"),
});

const updateSiteUpdateSchema = z.object(siteUpdateFields).partial();

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const siteUpdateIdSchema = z.object({ siteUpdateId: z.string().min(1) });
const shareSchema = z.object({ shared: z.boolean() });

export const registerSiteUpdateRoutes: FastifyPluginAsync<SiteUpdateRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  app.get("/projects/:projectId/site-updates", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_update:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const siteUpdates = await listSiteUpdates(prisma, context.organisationId, projectId);

    return reply.send({ siteUpdates, counts: { siteUpdates: siteUpdates.length } });
  });

  app.post("/projects/:projectId/site-updates", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_update:create");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createSiteUpdateSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    assertSiteUpdateDetails({
      progressPercent: input.progressPercent ?? null,
      workforceOnSite: input.workforceOnSite ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    });

    const siteUpdate = await createSiteUpdate(prisma, projectId, context.userId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteUpdateCreated,
      entityType: AUDIT_ENTITY_TYPES.siteUpdate,
      entityId: siteUpdate.id,
      metadata: { projectId, title: siteUpdate.title },
    });

    return reply.status(201).send({ siteUpdate });
  });

  app.patch("/site-updates/:siteUpdateId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_update:create");
    const { siteUpdateId } = siteUpdateIdSchema.parse(request.params);
    const input = updateSiteUpdateSchema.parse(request.body);

    const existing = await findOwnedSiteUpdate(prisma, context.organisationId, siteUpdateId);
    if (!existing) {
      throw notFound("Site update");
    }

    assertSiteUpdateDetails({
      progressPercent:
        input.progressPercent === undefined ? existing.progressPercent : input.progressPercent,
      workforceOnSite:
        input.workforceOnSite === undefined ? existing.workforceOnSite : input.workforceOnSite,
      latitude: input.latitude === undefined ? toNumber(existing.latitude) : input.latitude,
      longitude: input.longitude === undefined ? toNumber(existing.longitude) : input.longitude,
    });

    const siteUpdate = await updateSiteUpdate(prisma, context.organisationId, siteUpdateId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteUpdateUpdated,
      entityType: AUDIT_ENTITY_TYPES.siteUpdate,
      entityId: siteUpdateId,
      metadata: { projectId: existing.projectId, changed: Object.keys(input) },
    });

    return reply.send({ siteUpdate });
  });

  app.post("/site-updates/:siteUpdateId/share", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_update:create");
    const { siteUpdateId } = siteUpdateIdSchema.parse(request.params);
    const { shared } = shareSchema.parse(request.body);

    const existing = await findOwnedSiteUpdate(prisma, context.organisationId, siteUpdateId);
    if (!existing) {
      throw notFound("Site update");
    }

    const siteUpdate = await updateSiteUpdate(prisma, context.organisationId, siteUpdateId, {
      sharedWithClient: shared,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteUpdateSharedWithClient,
      entityType: AUDIT_ENTITY_TYPES.siteUpdate,
      entityId: siteUpdateId,
      metadata: { projectId: existing.projectId, shared },
    });

    return reply.send({ siteUpdate });
  });

  app.delete("/site-updates/:siteUpdateId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_update:create");
    const { siteUpdateId } = siteUpdateIdSchema.parse(request.params);

    const removed = await softDeleteSiteUpdate(
      prisma,
      context.organisationId,
      siteUpdateId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Site update");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteUpdateDeleted,
      entityType: AUDIT_ENTITY_TYPES.siteUpdate,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};

/** Prisma returns Decimal for numeric columns; normalise back to a number. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
