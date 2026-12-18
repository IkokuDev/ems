import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import { countAuditEvents, listAuditEvents } from "@ems/db";
import type { ServerEnv } from "@ems/config";
import { requireOrganisation } from "../auth/guards";

export interface AuditRoutesOptions {
  env: ServerEnv;
}

/**
 * Audit-trail routes.
 *
 * Every write across the platform already records an append-only audit event;
 * this exposes that history to the roles that may see it. Reads are scoped to
 * the caller's organisation and gated by `audit:read` — owners, administrators
 * and managers hold it, and everyone else is refused (403).
 *
 * Filters (entity type, action, actor) and a limit/offset window are accepted as
 * query parameters; an unrecognised value simply matches nothing rather than
 * failing, so a stale link never breaks the page.
 */

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const MAX_FILTER_LENGTH = 64;

const listAuditQuerySchema = z.object({
  entityType: z.string().trim().min(1).max(MAX_FILTER_LENGTH).optional(),
  action: z.string().trim().min(1).max(MAX_FILTER_LENGTH).optional(),
  actorUserId: z.string().trim().min(1).max(MAX_FILTER_LENGTH).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  offset: z.coerce.number().int().min(0).default(0),
});

export const registerAuditRoutes: FastifyPluginAsync<AuditRoutesOptions> = async (app, options) => {
  const { env } = options;

  app.get("/audit", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "audit:read");
    const query = listAuditQuerySchema.parse(request.query);

    const filters = {
      entityType: query.entityType,
      action: query.action,
      actorUserId: query.actorUserId,
    };

    const [events, total] = await Promise.all([
      listAuditEvents(prisma, context.organisationId, {
        ...filters,
        limit: query.limit,
        offset: query.offset,
      }),
      countAuditEvents(prisma, context.organisationId, filters),
    ]);

    return reply.send({
      events,
      counts: { events: events.length, total },
      page: { limit: query.limit, offset: query.offset },
    });
  });
};
