import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  changeSiteVisitStatus,
  createSiteVisit,
  findOwnedBuildingProject,
  findOwnedClientEnquiry,
  findOwnedClientLifecycle,
  findOwnedPhase,
  findOwnedProjectId,
  findOwnedSiteVisit,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listSiteVisitsForOrganisation,
  listSiteVisitsForProject,
  recordAuditEvent,
  softDeleteSiteVisit,
  updateSiteVisit,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  CLIENT_LIFECYCLE_STAGES,
  SITE_VISIT_STATUSES,
  SITE_VISIT_TYPES,
  assertSiteVisitCancellable,
  assertSiteVisitCompletable,
  assertSiteVisitDetails,
  assertSiteVisitSchedulable,
  assertSiteVisitStatusTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface SiteVisitRoutesOptions {
  env: ServerEnv;
}

/**
 * Site-visit routes: an in-person or remote viewing of a project, unit, or plot.
 *
 * Both a physical visit and a diaspora video walkthrough are the same record
 * with a different `type`, so a remote buyer is never a second-class prospect.
 * A visit may be linked to an enquiry, a relationship, or a single unit, but
 * none of those are required — a first visit can be recorded before the
 * relationship exists. Reads need `site_visit:read`; recording, scheduling,
 * completing, and cancelling need `site_visit:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const visitIdSchema = z.object({ visitId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const siteVisitFields = {
  stakeholderId: z.string().trim().min(1).nullish(),
  enquiryId: z.string().trim().min(1).nullish(),
  lifecycleId: z.string().trim().min(1).nullish(),
  unitId: z.string().trim().min(1).nullish(),
  buildingId: z.string().trim().min(1).nullish(),
  projectPhaseId: z.string().trim().min(1).nullish(),
  plotReference: z.string().trim().max(120).nullish(),
  type: z.enum(SITE_VISIT_TYPES).optional(),
  requestedDate: optionalDate,
  confirmedDate: optionalDate,
  attendees: z.string().trim().max(2000).nullish(),
  assignedToUserId: z.string().trim().min(1).nullish(),
  meetingLink: z.string().trim().max(500).nullish(),
  clientQuestions: z.string().trim().max(4000).nullish(),
  followUpAction: z.string().trim().max(2000).nullish(),
  outcome: z.string().trim().max(2000).nullish(),
  nextStage: z.enum(CLIENT_LIFECYCLE_STAGES).optional(),
  notes: z.string().trim().max(4000).nullish(),
} as const;

const writeSiteVisitSchema = z.object({ ...siteVisitFields });

const changeStatusSchema = z.object({
  status: z.enum(SITE_VISIT_STATUSES),
  confirmedDate: optionalDate,
  meetingLink: z.string().trim().max(500).nullish(),
  outcome: z.string().trim().max(2000).nullish(),
  clientQuestions: z.string().trim().max(4000).nullish(),
  followUpAction: z.string().trim().max(2000).nullish(),
  nextStage: z.enum(CLIENT_LIFECYCLE_STAGES).optional(),
});

function visitActionFor(status: string): string {
  switch (status) {
    case "SCHEDULED":
      return AUDIT_ACTIONS.siteVisitScheduled;
    case "COMPLETED":
      return AUDIT_ACTIONS.siteVisitCompleted;
    case "CANCELLED":
      return AUDIT_ACTIONS.siteVisitCancelled;
    default:
      return AUDIT_ACTIONS.siteVisitUpdated;
  }
}

export const registerSiteVisitRoutes: FastifyPluginAsync<SiteVisitRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertStakeholder(
    organisationId: string,
    projectId: string,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function assertEnquiry(
    organisationId: string,
    projectId: string,
    enquiryId: string,
  ): Promise<void> {
    const enquiry = await findOwnedClientEnquiry(prisma, organisationId, enquiryId);
    if (!enquiry || enquiry.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That enquiry is not on this project.");
    }
  }

  async function assertLifecycle(
    organisationId: string,
    projectId: string,
    lifecycleId: string,
  ): Promise<void> {
    const lifecycle = await findOwnedClientLifecycle(prisma, organisationId, lifecycleId);
    if (!lifecycle || lifecycle.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That relationship is not on this project.");
    }
  }

  async function assertUnit(
    organisationId: string,
    projectId: string,
    unitId: string,
  ): Promise<void> {
    const owned = await findOwnedUnitProject(prisma, organisationId, unitId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
    }
  }

  async function assertBuilding(
    organisationId: string,
    projectId: string,
    buildingId: string,
  ): Promise<void> {
    const owned = await findOwnedBuildingProject(prisma, organisationId, buildingId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The building does not belong to this project.");
    }
  }

  async function assertPhase(
    organisationId: string,
    projectId: string,
    phaseId: string,
  ): Promise<void> {
    const phase = await findOwnedPhase(prisma, organisationId, phaseId);
    if (!phase || phase.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That phase does not belong to this project.");
    }
  }

  async function requireVisit(organisationId: string, visitId: string) {
    const visit = await findOwnedSiteVisit(prisma, organisationId, visitId);
    if (!visit) {
      throw notFound("Site visit");
    }
    return visit;
  }

  app.get("/site-visits", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:read");
    const query = z
      .object({
        projectId: z.string().trim().min(1).optional(),
        status: z.enum(SITE_VISIT_STATUSES).optional(),
        type: z.enum(SITE_VISIT_TYPES).optional(),
        enquiryId: z.string().trim().min(1).optional(),
      })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const siteVisits = await listSiteVisitsForOrganisation(prisma, context.organisationId, {
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.enquiryId ? { enquiryId: query.enquiryId } : {}),
    });

    return reply.send({ siteVisits });
  });

  app.get("/projects/:projectId/site-visits", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const siteVisits = await listSiteVisitsForProject(prisma, context.organisationId, projectId);

    return reply.send({ siteVisits });
  });

  app.post("/projects/:projectId/site-visits", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = writeSiteVisitSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    const type = input.type ?? "PHYSICAL";
    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, projectId, input.stakeholderId);
    }
    if (input.enquiryId) {
      await assertEnquiry(context.organisationId, projectId, input.enquiryId);
    }
    if (input.lifecycleId) {
      await assertLifecycle(context.organisationId, projectId, input.lifecycleId);
    }
    if (input.unitId) {
      await assertUnit(context.organisationId, projectId, input.unitId);
    }
    if (input.buildingId) {
      await assertBuilding(context.organisationId, projectId, input.buildingId);
    }
    if (input.projectPhaseId) {
      await assertPhase(context.organisationId, projectId, input.projectPhaseId);
    }

    assertSiteVisitDetails({
      type,
      requestedDate: input.requestedDate ?? null,
      confirmedDate: input.confirmedDate ?? null,
      meetingLink: input.meetingLink ?? null,
    });

    const siteVisit = await createSiteVisit(prisma, {
      organisationId: context.organisationId,
      projectId,
      enquiryId: input.enquiryId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      unitId: input.unitId ?? null,
      buildingId: input.buildingId ?? null,
      projectPhaseId: input.projectPhaseId ?? null,
      plotReference: input.plotReference ?? null,
      type,
      requestedDate: input.requestedDate ?? null,
      confirmedDate: input.confirmedDate ?? null,
      attendees: input.attendees ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      meetingLink: input.meetingLink ?? null,
      clientQuestions: input.clientQuestions ?? null,
      followUpAction: input.followUpAction ?? null,
      outcome: input.outcome ?? null,
      nextStage: input.nextStage ?? null,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteVisitCreated,
      entityType: AUDIT_ENTITY_TYPES.siteVisit,
      entityId: siteVisit.id,
      metadata: { projectId, type: siteVisit.type, status: siteVisit.status },
    });

    return reply.status(201).send({ siteVisit });
  });

  app.get("/site-visits/:visitId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:read");
    const { visitId } = visitIdSchema.parse(request.params);

    const siteVisit = await requireVisit(context.organisationId, visitId);

    return reply.send({ siteVisit });
  });

  app.patch("/site-visits/:visitId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:manage");
    const { visitId } = visitIdSchema.parse(request.params);
    const input = writeSiteVisitSchema.parse(request.body);

    const existing = await requireVisit(context.organisationId, visitId);
    const projectId = existing.projectId;

    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, projectId, input.stakeholderId);
    }
    if (input.enquiryId) {
      await assertEnquiry(context.organisationId, projectId, input.enquiryId);
    }
    if (input.lifecycleId) {
      await assertLifecycle(context.organisationId, projectId, input.lifecycleId);
    }
    if (input.unitId) {
      await assertUnit(context.organisationId, projectId, input.unitId);
    }
    if (input.buildingId) {
      await assertBuilding(context.organisationId, projectId, input.buildingId);
    }
    if (input.projectPhaseId) {
      await assertPhase(context.organisationId, projectId, input.projectPhaseId);
    }

    assertSiteVisitDetails({
      type: input.type ?? existing.type,
      requestedDate:
        input.requestedDate === undefined ? existing.requestedDate : input.requestedDate,
      confirmedDate:
        input.confirmedDate === undefined ? existing.confirmedDate : input.confirmedDate,
      meetingLink: input.meetingLink === undefined ? existing.meetingLink : input.meetingLink,
    });

    const siteVisit = await updateSiteVisit(prisma, context.organisationId, visitId, {
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.lifecycleId === undefined ? {} : { lifecycleId: input.lifecycleId }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.buildingId === undefined ? {} : { buildingId: input.buildingId }),
      ...(input.projectPhaseId === undefined ? {} : { projectPhaseId: input.projectPhaseId }),
      ...(input.plotReference === undefined ? {} : { plotReference: input.plotReference }),
      ...(input.type === undefined ? {} : { type: input.type }),
      ...(input.requestedDate === undefined ? {} : { requestedDate: input.requestedDate }),
      ...(input.confirmedDate === undefined ? {} : { confirmedDate: input.confirmedDate }),
      ...(input.attendees === undefined ? {} : { attendees: input.attendees }),
      ...(input.assignedToUserId === undefined ? {} : { assignedToUserId: input.assignedToUserId }),
      ...(input.meetingLink === undefined ? {} : { meetingLink: input.meetingLink }),
      ...(input.clientQuestions === undefined ? {} : { clientQuestions: input.clientQuestions }),
      ...(input.followUpAction === undefined ? {} : { followUpAction: input.followUpAction }),
      ...(input.outcome === undefined ? {} : { outcome: input.outcome }),
      ...(input.nextStage === undefined ? {} : { nextStage: input.nextStage }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });
    if (!siteVisit) {
      throw notFound("Site visit");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteVisitUpdated,
      entityType: AUDIT_ENTITY_TYPES.siteVisit,
      entityId: siteVisit.id,
      metadata: { projectId, changed: Object.keys(input) },
    });

    return reply.send({ siteVisit });
  });

  app.post("/site-visits/:visitId/status", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:manage");
    const { visitId } = visitIdSchema.parse(request.params);
    const input = changeStatusSchema.parse(request.body);

    const existing = await requireVisit(context.organisationId, visitId);
    assertSiteVisitStatusTransition(existing.status, input.status);

    if (input.status === "SCHEDULED") {
      assertSiteVisitSchedulable(existing.status);
    } else if (input.status === "COMPLETED") {
      assertSiteVisitCompletable(existing.status);
    } else if (input.status === "CANCELLED") {
      assertSiteVisitCancellable(existing.status);
    }

    assertSiteVisitDetails({
      type: existing.type,
      requestedDate: existing.requestedDate,
      confirmedDate:
        input.confirmedDate === undefined ? existing.confirmedDate : input.confirmedDate,
      meetingLink: input.meetingLink === undefined ? existing.meetingLink : input.meetingLink,
    });

    const details: Parameters<typeof updateSiteVisit>[3] = {};
    if (input.confirmedDate !== undefined) {
      details.confirmedDate = input.confirmedDate;
    }
    if (input.meetingLink !== undefined) {
      details.meetingLink = input.meetingLink;
    }
    if (input.outcome !== undefined) {
      details.outcome = input.outcome;
    }
    if (input.clientQuestions !== undefined) {
      details.clientQuestions = input.clientQuestions;
    }
    if (input.followUpAction !== undefined) {
      details.followUpAction = input.followUpAction;
    }
    if (input.nextStage !== undefined) {
      details.nextStage = input.nextStage;
    }
    if (Object.keys(details).length > 0) {
      await updateSiteVisit(prisma, context.organisationId, visitId, details);
    }

    const siteVisit = await changeSiteVisitStatus(
      prisma,
      context.organisationId,
      visitId,
      input.status,
    );
    if (!siteVisit) {
      throw notFound("Site visit");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: visitActionFor(input.status),
      entityType: AUDIT_ENTITY_TYPES.siteVisit,
      entityId: siteVisit.id,
      metadata: { projectId: siteVisit.projectId, from: existing.status, to: siteVisit.status },
    });

    return reply.send({ siteVisit });
  });

  app.delete("/site-visits/:visitId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "site_visit:manage");
    const { visitId } = visitIdSchema.parse(request.params);

    await requireVisit(context.organisationId, visitId);

    const removed = await softDeleteSiteVisit(prisma, context.organisationId, visitId, new Date());
    if (!removed) {
      throw notFound("Site visit");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.siteVisitUpdated,
      entityType: AUDIT_ENTITY_TYPES.siteVisit,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
