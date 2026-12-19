import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createClientIssue,
  findOwnedClientIssue,
  findOwnedProjectId,
  findOwnedStakeholder,
  listClientIssuesForProject,
  recordAuditEvent,
  respondToClientIssue,
  softDeleteClientIssue,
  updateClientIssue,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  CLIENT_ISSUE_CATEGORIES,
  CLIENT_ISSUE_STATUSES,
  assertClientIssueDetails,
  assertClientIssueRespondable,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ClientIssueRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-issue routes: the questions, requests, defects, and complaints a client
 * raises, and the organisation's answer to each.
 *
 * An issue is scoped through its owning project, so another tenant's issue can
 * never be reached even if its opaque id is known. Reads need `client:read`;
 * raising on a client's behalf, answering, editing, and removing need
 * `client:manage`. A client raises and reads their own issues exclusively
 * through the portal.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const issueIdSchema = z.object({ issueId: z.string().min(1) });

const createIssueSchema = z.object({
  stakeholderId: z.string().trim().min(1),
  title: z.string().trim().min(3).max(200),
  body: z.string().trim().max(4000).nullish(),
  category: z.enum(CLIENT_ISSUE_CATEGORIES),
});

const updateIssueSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  body: z.string().trim().max(4000).nullish(),
  category: z.enum(CLIENT_ISSUE_CATEGORIES).optional(),
});

const respondIssueSchema = z.object({
  response: z.string().trim().min(2).max(4000),
  status: z.enum(CLIENT_ISSUE_STATUSES),
});

export const registerClientIssueRoutes: FastifyPluginAsync<ClientIssueRoutesOptions> = async (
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

  /** A stakeholder named on an issue must belong to the same project. */
  async function assertStakeholderOnProject(
    organisationId: string,
    projectId: string,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  /** Load an issue the caller may reach, or 404. */
  async function requireIssue(organisationId: string, issueId: string) {
    const issue = await findOwnedClientIssue(prisma, organisationId, issueId);
    if (!issue) {
      throw notFound("Issue");
    }
    return issue;
  }

  app.get("/projects/:projectId/issues", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const issues = await listClientIssuesForProject(prisma, context.organisationId, projectId);

    return reply.send({ issues });
  });

  app.post("/projects/:projectId/issues", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createIssueSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    assertClientIssueDetails({ title: input.title, category: input.category });

    const issue = await createClientIssue(prisma, {
      projectId,
      stakeholderId: input.stakeholderId,
      authorUserId: context.userId,
      title: input.title,
      body: input.body ?? null,
      category: input.category,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientIssueCreated,
      entityType: AUDIT_ENTITY_TYPES.clientIssue,
      entityId: issue.id,
      metadata: { projectId, category: issue.category },
    });

    return reply.status(201).send({ issue });
  });

  app.patch("/issues/:issueId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { issueId } = issueIdSchema.parse(request.params);
    const input = updateIssueSchema.parse(request.body);

    const existing = await requireIssue(context.organisationId, issueId);

    if (input.title !== undefined) {
      assertClientIssueDetails({
        title: input.title,
        category: input.category ?? existing.category,
      });
    }

    const issue = await updateClientIssue(prisma, context.organisationId, issueId, {
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.body === undefined ? {} : { body: input.body }),
      ...(input.category === undefined ? {} : { category: input.category }),
    });

    if (!issue) {
      throw notFound("Issue");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientIssueUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientIssue,
      entityId: issue.id,
      metadata: { projectId: issue.projectId, changed: Object.keys(input) },
    });

    return reply.send({ issue });
  });

  app.post("/issues/:issueId/respond", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { issueId } = issueIdSchema.parse(request.params);
    const input = respondIssueSchema.parse(request.body);

    const existing = await requireIssue(context.organisationId, issueId);
    assertClientIssueRespondable(existing.status);

    const issue = await respondToClientIssue(prisma, context.organisationId, issueId, {
      response: input.response,
      status: input.status,
      respondedByUserId: context.userId,
      at: new Date(),
    });

    if (!issue) {
      throw notFound("Issue");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientIssueResponded,
      entityType: AUDIT_ENTITY_TYPES.clientIssue,
      entityId: issue.id,
      metadata: { projectId: issue.projectId, status: issue.status },
    });

    return reply.send({ issue });
  });

  app.delete("/issues/:issueId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { issueId } = issueIdSchema.parse(request.params);

    await requireIssue(context.organisationId, issueId);

    const removed = await softDeleteClientIssue(
      prisma,
      context.organisationId,
      issueId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Issue");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientIssueDeleted,
      entityType: AUDIT_ENTITY_TYPES.clientIssue,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
