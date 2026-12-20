import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  changeClientEnquiryStatus,
  createClientEnquiry,
  findOwnedClientEnquiry,
  findOwnedProjectId,
  findOwnedStakeholder,
  listClientEnquiriesForOrganisation,
  listClientEnquiriesForProject,
  recordAuditEvent,
  softDeleteClientEnquiry,
  updateClientEnquiry,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  ENQUIRY_CLIENT_TYPES,
  ENQUIRY_INTENDED_USES,
  ENQUIRY_PROFILES,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  assertEnquiryConvertible,
  assertEnquiryDetails,
  assertEnquiryStatusTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ClientEnquiryRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-enquiry routes: the prospect, before they are a purchaser.
 *
 * An enquiry records who is asking, what they are looking for, and who owns the
 * follow-up, so a walk-in or a website lead is captured with a next action
 * instead of starting from memory. It may name a project, but it does not need
 * one — a walk-in can be recorded before a development is chosen. Reads need
 * `enquiry:read`; creating, editing, moving, and closing need `enquiry:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const enquiryIdSchema = z.object({ enquiryId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const optionalAmount = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.number().nullable())
  .optional();

const enquiryFields = {
  stakeholderId: z.string().trim().min(1).nullish(),
  source: z.enum(ENQUIRY_SOURCES).optional(),
  referralName: z.string().trim().max(200).nullish(),
  clientType: z.enum(ENQUIRY_CLIENT_TYPES).optional(),
  intendedUse: z.enum(ENQUIRY_INTENDED_USES).optional(),
  profile: z.enum(ENQUIRY_PROFILES).optional(),
  contactEmail: z.string().trim().email().max(320).nullish(),
  contactPhone: z.string().trim().max(40).nullish(),
  preferredLocation: z.string().trim().max(200).nullish(),
  preferredProperty: z.string().trim().max(200).nullish(),
  budgetMinAmount: optionalAmount,
  budgetMaxAmount: optionalAmount,
  paymentPreference: z.string().trim().max(200).nullish(),
  approvedMaterials: z.string().trim().max(4000).nullish(),
  assignedToUserId: z.string().trim().min(1).nullish(),
  followUpOwnerUserId: z.string().trim().min(1).nullish(),
  followUpDate: optionalDate,
  nextAction: z.string().trim().max(300).nullish(),
  notes: z.string().trim().max(4000).nullish(),
} as const;

const createEnquirySchema = z.object({
  ...enquiryFields,
  projectId: z.string().trim().min(1).nullish(),
  contactName: z.string().trim().min(2).max(200),
  currency: z.string().trim().length(3).optional(),
  status: z.enum(ENQUIRY_STATUSES).optional(),
});

const updateEnquirySchema = z.object({
  ...enquiryFields,
  projectId: z.string().trim().min(1).nullish(),
  contactName: z.string().trim().min(2).max(200).optional(),
});

const changeStatusSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES),
  // Only read when the move is into CONVERTED: the relationship this enquiry
  // turns into.
  stakeholderId: z.string().trim().min(1).nullish(),
});

export const registerClientEnquiryRoutes: FastifyPluginAsync<ClientEnquiryRoutesOptions> = async (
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
    projectId: string | null,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || (projectId !== null && stakeholder.projectId !== projectId)) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function requireEnquiry(organisationId: string, enquiryId: string) {
    const enquiry = await findOwnedClientEnquiry(prisma, organisationId, enquiryId);
    if (!enquiry) {
      throw notFound("Enquiry");
    }
    return enquiry;
  }

  app.get("/client-enquiries", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:read");
    const query = z
      .object({
        projectId: z.string().trim().min(1).optional(),
        status: z.enum(ENQUIRY_STATUSES).optional(),
        assignedToUserId: z.string().trim().min(1).optional(),
      })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const enquiries = await listClientEnquiriesForOrganisation(prisma, context.organisationId, {
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.assignedToUserId ? { assignedToUserId: query.assignedToUserId } : {}),
    });

    return reply.send({ enquiries });
  });

  app.get("/projects/:projectId/client-enquiries", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const enquiries = await listClientEnquiriesForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ enquiries });
  });

  app.post("/client-enquiries", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:manage");
    const input = createEnquirySchema.parse(request.body);

    if (input.projectId) {
      await assertProject(context.organisationId, input.projectId);
    }
    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, input.projectId ?? null, input.stakeholderId);
    }

    assertEnquiryDetails({
      budgetMinAmount: input.budgetMinAmount ?? null,
      budgetMaxAmount: input.budgetMaxAmount ?? null,
    });

    const enquiry = await createClientEnquiry(prisma, {
      organisationId: context.organisationId,
      projectId: input.projectId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      ...(input.source ? { source: input.source } : {}),
      referralName: input.referralName ?? null,
      ...(input.clientType ? { clientType: input.clientType } : {}),
      ...(input.intendedUse ? { intendedUse: input.intendedUse } : {}),
      ...(input.profile ? { profile: input.profile } : {}),
      contactName: input.contactName,
      contactEmail: input.contactEmail ?? null,
      contactPhone: input.contactPhone ?? null,
      preferredLocation: input.preferredLocation ?? null,
      preferredProperty: input.preferredProperty ?? null,
      budgetMinAmount: input.budgetMinAmount ?? null,
      budgetMaxAmount: input.budgetMaxAmount ?? null,
      ...(input.currency ? { currency: input.currency } : {}),
      paymentPreference: input.paymentPreference ?? null,
      approvedMaterials: input.approvedMaterials ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      followUpOwnerUserId: input.followUpOwnerUserId ?? null,
      followUpDate: input.followUpDate ?? null,
      nextAction: input.nextAction ?? null,
      notes: input.notes ?? null,
      ...(input.status ? { status: input.status } : {}),
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.enquiryCreated,
      entityType: AUDIT_ENTITY_TYPES.clientEnquiry,
      entityId: enquiry.id,
      metadata: { projectId: enquiry.projectId, status: enquiry.status },
    });

    return reply.status(201).send({ enquiry });
  });

  app.get("/client-enquiries/:enquiryId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:read");
    const { enquiryId } = enquiryIdSchema.parse(request.params);

    const enquiry = await requireEnquiry(context.organisationId, enquiryId);

    return reply.send({ enquiry });
  });

  app.patch("/client-enquiries/:enquiryId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:manage");
    const { enquiryId } = enquiryIdSchema.parse(request.params);
    const input = updateEnquirySchema.parse(request.body);

    const existing = await requireEnquiry(context.organisationId, enquiryId);

    const projectId = input.projectId === undefined ? existing.projectId : input.projectId;
    if (input.projectId) {
      await assertProject(context.organisationId, input.projectId);
    }
    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, projectId ?? null, input.stakeholderId);
    }

    assertEnquiryDetails({
      budgetMinAmount: input.budgetMinAmount ?? null,
      budgetMaxAmount: input.budgetMaxAmount ?? null,
    });

    const enquiry = await updateClientEnquiry(prisma, context.organisationId, enquiryId, {
      ...(input.projectId === undefined ? {} : { projectId: input.projectId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.source === undefined ? {} : { source: input.source }),
      ...(input.referralName === undefined ? {} : { referralName: input.referralName }),
      ...(input.clientType === undefined ? {} : { clientType: input.clientType }),
      ...(input.intendedUse === undefined ? {} : { intendedUse: input.intendedUse }),
      ...(input.profile === undefined ? {} : { profile: input.profile }),
      ...(input.contactName === undefined ? {} : { contactName: input.contactName }),
      ...(input.contactEmail === undefined ? {} : { contactEmail: input.contactEmail }),
      ...(input.contactPhone === undefined ? {} : { contactPhone: input.contactPhone }),
      ...(input.preferredLocation === undefined
        ? {}
        : { preferredLocation: input.preferredLocation }),
      ...(input.preferredProperty === undefined
        ? {}
        : { preferredProperty: input.preferredProperty }),
      ...(input.budgetMinAmount === undefined ? {} : { budgetMinAmount: input.budgetMinAmount }),
      ...(input.budgetMaxAmount === undefined ? {} : { budgetMaxAmount: input.budgetMaxAmount }),
      ...(input.paymentPreference === undefined
        ? {}
        : { paymentPreference: input.paymentPreference }),
      ...(input.approvedMaterials === undefined
        ? {}
        : { approvedMaterials: input.approvedMaterials }),
      ...(input.assignedToUserId === undefined ? {} : { assignedToUserId: input.assignedToUserId }),
      ...(input.followUpOwnerUserId === undefined
        ? {}
        : { followUpOwnerUserId: input.followUpOwnerUserId }),
      ...(input.followUpDate === undefined ? {} : { followUpDate: input.followUpDate }),
      ...(input.nextAction === undefined ? {} : { nextAction: input.nextAction }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });
    if (!enquiry) {
      throw notFound("Enquiry");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.enquiryUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientEnquiry,
      entityId: enquiry.id,
      metadata: { projectId: enquiry.projectId, changed: Object.keys(input) },
    });

    return reply.send({ enquiry });
  });

  app.post("/client-enquiries/:enquiryId/status", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:manage");
    const { enquiryId } = enquiryIdSchema.parse(request.params);
    const input = changeStatusSchema.parse(request.body);

    const existing = await requireEnquiry(context.organisationId, enquiryId);
    assertEnquiryStatusTransition(existing.status, input.status);

    let linkedStakeholderId: string | null = null;
    if (input.status === "CONVERTED") {
      assertEnquiryConvertible(existing.status);
      if (input.stakeholderId) {
        await assertStakeholder(context.organisationId, existing.projectId, input.stakeholderId);
        await updateClientEnquiry(prisma, context.organisationId, enquiryId, {
          stakeholderId: input.stakeholderId,
        });
        linkedStakeholderId = input.stakeholderId;
      }
    }

    const enquiry = await changeClientEnquiryStatus(
      prisma,
      context.organisationId,
      enquiryId,
      input.status,
    );
    if (!enquiry) {
      throw notFound("Enquiry");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action:
        input.status === "CONVERTED"
          ? AUDIT_ACTIONS.enquiryConverted
          : AUDIT_ACTIONS.enquiryUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientEnquiry,
      entityId: enquiry.id,
      metadata: {
        projectId: enquiry.projectId,
        from: existing.status,
        to: enquiry.status,
        ...(linkedStakeholderId ? { stakeholderId: linkedStakeholderId } : {}),
      },
    });

    return reply.send({ enquiry });
  });

  app.delete("/client-enquiries/:enquiryId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "enquiry:manage");
    const { enquiryId } = enquiryIdSchema.parse(request.params);

    await requireEnquiry(context.organisationId, enquiryId);

    const removed = await softDeleteClientEnquiry(
      prisma,
      context.organisationId,
      enquiryId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Enquiry");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.enquiryUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientEnquiry,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
