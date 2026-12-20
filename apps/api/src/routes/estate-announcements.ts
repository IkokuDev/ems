import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  archiveEstateAnnouncement,
  createEstateAnnouncement,
  findOwnedEstateAnnouncement,
  findOwnedProjectId,
  listEstateAnnouncementsForProject,
  publishEstateAnnouncement,
  recordAuditEvent,
  softDeleteEstateAnnouncement,
  updateEstateAnnouncement,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  ESTATE_ANNOUNCEMENT_CATEGORIES,
  ESTATE_ANNOUNCEMENT_STATUSES,
  assertEstateAnnouncementArchivable,
  assertEstateAnnouncementDetails,
  assertEstateAnnouncementPublishable,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface EstateAnnouncementRoutesOptions {
  env: ServerEnv;
}

/**
 * Estate-announcement routes: the notices an estate publishes to everyone who
 * lives in or holds an interest in it.
 *
 * An announcement is drafted and then published; only a published notice is
 * shown to residents. It is scoped through its owning project, so another
 * tenant's notice can never be reached even if its opaque id is known. Reads
 * need `estate:read`; every write needs `estate:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const announcementIdSchema = z.object({ announcementId: z.string().min(1) });

const announcementFields = {
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(8000),
  category: z.enum(ESTATE_ANNOUNCEMENT_CATEGORIES),
};

const createEstateAnnouncementSchema = z.object({
  ...announcementFields,
  category: announcementFields.category.default("GENERAL"),
  status: z.enum(ESTATE_ANNOUNCEMENT_STATUSES).optional(),
});
const updateEstateAnnouncementSchema = z.object(announcementFields).partial();

const listQuerySchema = z.object({ status: z.enum(ESTATE_ANNOUNCEMENT_STATUSES).optional() });

export const registerEstateAnnouncementRoutes: FastifyPluginAsync<EstateAnnouncementRoutesOptions> =
  async (app, options) => {
    const { env } = options;

    async function assertProject(organisationId: string, projectId: string): Promise<void> {
      if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
        throw notFound("Project");
      }
    }

    async function requireAnnouncement(organisationId: string, announcementId: string) {
      const announcement = await findOwnedEstateAnnouncement(
        prisma,
        organisationId,
        announcementId,
      );
      if (!announcement) {
        throw notFound("Estate announcement");
      }
      return announcement;
    }

    app.get("/projects/:projectId/estate-announcements", async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:read");
      const { projectId } = projectIdSchema.parse(request.params);
      const { status } = listQuerySchema.parse(request.query ?? {});

      await assertProject(context.organisationId, projectId);

      const estateAnnouncements = await listEstateAnnouncementsForProject(
        prisma,
        context.organisationId,
        projectId,
        { ...(status ? { status } : {}) },
      );

      return reply.send({ estateAnnouncements });
    });

    app.post("/projects/:projectId/estate-announcements", async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
      const { projectId } = projectIdSchema.parse(request.params);
      const input = createEstateAnnouncementSchema.parse(request.body);

      await assertProject(context.organisationId, projectId);
      assertEstateAnnouncementDetails({ title: input.title, body: input.body });

      const estateAnnouncement = await createEstateAnnouncement(prisma, {
        organisationId: context.organisationId,
        projectId,
        title: input.title,
        body: input.body,
        category: input.category,
        ...(input.status ? { status: input.status } : {}),
        createdByUserId: context.userId,
      });

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.estateAnnouncementCreated,
        entityType: AUDIT_ENTITY_TYPES.estateAnnouncement,
        entityId: estateAnnouncement.id,
        metadata: { projectId, title: estateAnnouncement.title, category: estateAnnouncement.category },
      });

      return reply.status(201).send({ estateAnnouncement });
    });

    app.patch("/estate-announcements/:announcementId", async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
      const { announcementId } = announcementIdSchema.parse(request.params);
      const input = updateEstateAnnouncementSchema.parse(request.body);

      const existing = await requireAnnouncement(context.organisationId, announcementId);

      if (input.title !== undefined || input.body !== undefined) {
        assertEstateAnnouncementDetails({
          title: input.title ?? existing.title,
          body: input.body ?? existing.body,
        });
      }

      const estateAnnouncement = await updateEstateAnnouncement(
        prisma,
        context.organisationId,
        announcementId,
        {
          ...(input.title === undefined ? {} : { title: input.title }),
          ...(input.body === undefined ? {} : { body: input.body }),
          ...(input.category === undefined ? {} : { category: input.category }),
        },
      );
      if (!estateAnnouncement) {
        throw notFound("Estate announcement");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.estateAnnouncementUpdated,
        entityType: AUDIT_ENTITY_TYPES.estateAnnouncement,
        entityId: estateAnnouncement.id,
        metadata: { projectId: estateAnnouncement.projectId, changed: Object.keys(input) },
      });

      return reply.send({ estateAnnouncement });
    });

    app.post("/estate-announcements/:announcementId/publish", async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
      const { announcementId } = announcementIdSchema.parse(request.params);

      const existing = await requireAnnouncement(context.organisationId, announcementId);
      assertEstateAnnouncementPublishable(existing.status);

      const estateAnnouncement = await publishEstateAnnouncement(
        prisma,
        context.organisationId,
        announcementId,
        { publishedByUserId: context.userId, at: new Date() },
      );
      if (!estateAnnouncement) {
        throw notFound("Estate announcement");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.estateAnnouncementPublished,
        entityType: AUDIT_ENTITY_TYPES.estateAnnouncement,
        entityId: estateAnnouncement.id,
        metadata: { projectId: estateAnnouncement.projectId, title: estateAnnouncement.title },
      });

      return reply.send({ estateAnnouncement });
    });

    app.post("/estate-announcements/:announcementId/archive", async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
      const { announcementId } = announcementIdSchema.parse(request.params);

      const existing = await requireAnnouncement(context.organisationId, announcementId);
      assertEstateAnnouncementArchivable(existing.status);

      const estateAnnouncement = await archiveEstateAnnouncement(
        prisma,
        context.organisationId,
        announcementId,
        { at: new Date() },
      );
      if (!estateAnnouncement) {
        throw notFound("Estate announcement");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.estateAnnouncementArchived,
        entityType: AUDIT_ENTITY_TYPES.estateAnnouncement,
        entityId: estateAnnouncement.id,
        metadata: { projectId: estateAnnouncement.projectId, title: estateAnnouncement.title },
      });

      return reply.send({ estateAnnouncement });
    });

    app.delete("/estate-announcements/:announcementId", async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
      const { announcementId } = announcementIdSchema.parse(request.params);

      await requireAnnouncement(context.organisationId, announcementId);

      const removed = await softDeleteEstateAnnouncement(
        prisma,
        context.organisationId,
        announcementId,
        new Date(),
      );
      if (!removed) {
        throw notFound("Estate announcement");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.estateAnnouncementDeleted,
        entityType: AUDIT_ENTITY_TYPES.estateAnnouncement,
        entityId: removed.id,
        metadata: { projectId: removed.projectId, title: removed.title },
      });

      return reply.status(204).send();
    });
  };
