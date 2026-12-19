import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createVariation,
  decideVariation,
  findOwnedProjectId,
  findOwnedVariation,
  listVariationsForProject,
  recordAuditEvent,
  softDeleteVariation,
  submitVariation,
  updateVariation,
} from "@ems/db";
import type { VariationRecord } from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  VARIATION_TYPES,
  assertVariationAmount,
  assertVariationDecidable,
  assertVariationEditable,
  assertVariationSubmittable,
  summariseVariations,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface VariationRoutesOptions {
  env: ServerEnv;
}

/**
 * Variation (change-order) routes.
 *
 * A variation is a change to a project's scope that carries a commercial
 * impact. It hangs off the project exactly as every other project record does,
 * so it is scoped through the owning project's organisation and a variation in
 * another tenant can never be reached even if its opaque id is known.
 *
 * Reads need `finance:read`; every write needs `finance:manage`. A variation is
 * drafted, submitted for a decision, then approved or rejected: it may be
 * changed only while a draft, submitted only from a draft, and decided only
 * once submitted. Only an approved variation moves the revised contract figure.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const variationIdSchema = z.object({ variationId: z.string().min(1) });

const variationFields = {
  reference: z.string().trim().max(60).nullish(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullish(),
  amount: z.coerce.number(),
  reason: z.string().trim().max(1000).nullish(),
};

const createVariationSchema = z.object({
  ...variationFields,
  type: z.enum(VARIATION_TYPES).optional(),
});

const updateVariationSchema = z
  .object({ ...variationFields, type: z.enum(VARIATION_TYPES) })
  .partial();

/** The commercial effect of a project's variations, from the stored rows. */
function summarise(variations: VariationRecord[]) {
  return summariseVariations(
    variations.map((variation) => ({
      type: variation.type,
      amount: Number(variation.amount),
      status: variation.status,
    })),
  );
}

export const registerVariationRoutes: FastifyPluginAsync<VariationRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any read or write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** Load a variation the caller may reach and confirm it is still editable. */
  async function requireDraftVariation(organisationId: string, variationId: string) {
    const variation = await findOwnedVariation(prisma, organisationId, variationId);
    if (!variation) {
      throw notFound("Variation");
    }
    assertVariationEditable(variation.status);
    return variation;
  }

  app.get("/projects/:projectId/variations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const variations = await listVariationsForProject(prisma, context.organisationId, projectId);

    return reply.send({ variations, summary: summarise(variations) });
  });

  app.post("/projects/:projectId/variations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createVariationSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertVariationAmount(input.amount);

    const variation = await createVariation(prisma, projectId, {
      reference: input.reference ?? null,
      title: input.title,
      description: input.description ?? null,
      type: input.type ?? "ADDITION",
      amount: input.amount,
      reason: input.reason ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.variationCreated,
      entityType: AUDIT_ENTITY_TYPES.variation,
      entityId: variation.id,
      metadata: { projectId, title: variation.title, type: variation.type, amount: input.amount },
    });

    return reply.status(201).send({ variation });
  });

  app.patch("/variations/:variationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { variationId } = variationIdSchema.parse(request.params);
    const input = updateVariationSchema.parse(request.body);

    await requireDraftVariation(context.organisationId, variationId);

    if (input.amount !== undefined) {
      assertVariationAmount(input.amount);
    }

    const variation = await updateVariation(prisma, context.organisationId, variationId, {
      ...(input.reference === undefined ? {} : { reference: input.reference }),
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.type === undefined ? {} : { type: input.type }),
      ...(input.amount === undefined ? {} : { amount: input.amount }),
      ...(input.reason === undefined ? {} : { reason: input.reason }),
    });

    if (!variation) {
      throw notFound("Variation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.variationUpdated,
      entityType: AUDIT_ENTITY_TYPES.variation,
      entityId: variationId,
      metadata: { projectId: variation.projectId, changed: Object.keys(input) },
    });

    return reply.send({ variation });
  });

  app.post("/variations/:variationId/submit", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { variationId } = variationIdSchema.parse(request.params);

    const existing = await findOwnedVariation(prisma, context.organisationId, variationId);
    if (!existing) {
      throw notFound("Variation");
    }
    assertVariationSubmittable(existing.status);

    const variation = await submitVariation(
      prisma,
      context.organisationId,
      variationId,
      new Date(),
    );
    if (!variation) {
      throw notFound("Variation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.variationSubmitted,
      entityType: AUDIT_ENTITY_TYPES.variation,
      entityId: variationId,
      metadata: { projectId: variation.projectId, title: variation.title },
    });

    return reply.send({ variation });
  });

  /** Approve or reject a submitted variation. */
  async function decide(
    request: FastifyRequest,
    reply: FastifyReply,
    status: "APPROVED" | "REJECTED",
  ) {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { variationId } = variationIdSchema.parse(request.params);

    const existing = await findOwnedVariation(prisma, context.organisationId, variationId);
    if (!existing) {
      throw notFound("Variation");
    }
    assertVariationDecidable(existing.status);

    const variation = await decideVariation(
      prisma,
      context.organisationId,
      variationId,
      status,
      context.userId,
      new Date(),
    );
    if (!variation) {
      throw notFound("Variation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action:
        status === "APPROVED" ? AUDIT_ACTIONS.variationApproved : AUDIT_ACTIONS.variationRejected,
      entityType: AUDIT_ENTITY_TYPES.variation,
      entityId: variationId,
      metadata: {
        projectId: variation.projectId,
        title: variation.title,
        type: variation.type,
        amount: Number(variation.amount),
      },
    });

    return reply.send({ variation });
  }

  app.post("/variations/:variationId/approve", (request, reply) =>
    decide(request, reply, "APPROVED"),
  );

  app.post("/variations/:variationId/reject", (request, reply) =>
    decide(request, reply, "REJECTED"),
  );

  app.delete("/variations/:variationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { variationId } = variationIdSchema.parse(request.params);

    await requireDraftVariation(context.organisationId, variationId);

    const removed = await softDeleteVariation(
      prisma,
      context.organisationId,
      variationId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Variation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.variationDeleted,
      entityType: AUDIT_ENTITY_TYPES.variation,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
