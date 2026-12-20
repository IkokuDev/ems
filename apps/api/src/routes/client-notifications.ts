import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  countUnreadClientNotifications,
  listClientNotificationsForRecipient,
  markAllClientNotificationsRead,
  markClientNotificationRead,
  recordAuditEvent,
} from "@ems/db";
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ClientNotificationRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-notification routes: the record of what a client was told.
 *
 * A notification belongs to one recipient, so every route here is scoped to the
 * signed-in user's own notifications. Read/unread state is tracked now; the
 * record itself is the source of truth, and external delivery is deferred.
 */

const notificationIdSchema = z.object({ notificationId: z.string().min(1) });

export const registerClientNotificationRoutes: FastifyPluginAsync<
  ClientNotificationRoutesOptions
> = async (app, options) => {
  const { env } = options;

  app.get("/portal/notifications", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const query = z
      .object({ unreadOnly: z.coerce.boolean().optional() })
      .parse(request.query ?? {});

    const [notifications, unreadCount] = await Promise.all([
      listClientNotificationsForRecipient(prisma, context.userId, {
        ...(query.unreadOnly ? { unreadOnly: true } : {}),
      }),
      countUnreadClientNotifications(prisma, context.userId),
    ]);

    return reply.send({ notifications, unreadCount });
  });

  app.post("/portal/notifications/:notificationId/read", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { notificationId } = notificationIdSchema.parse(request.params);

    const notification = await markClientNotificationRead(
      prisma,
      context.userId,
      notificationId,
      new Date(),
    );
    if (!notification) {
      throw notFound("Notification");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientNotificationRead,
      entityType: AUDIT_ENTITY_TYPES.clientNotification,
      entityId: notification.id,
    });

    return reply.send({ notification });
  });

  app.post("/portal/notifications/read-all", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");

    const result = await markAllClientNotificationsRead(prisma, context.userId, new Date());

    return reply.send({ updated: result.count });
  });
};
