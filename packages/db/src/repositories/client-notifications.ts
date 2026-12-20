import type {
  ClientNotificationType,
  NotificationDeliveryState,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Client notification repository. A notification is a record for one recipient;
 * read/unread state is tracked now and `deliveryState` is the hook for a later
 * external channel. The record itself is the source of truth, so adding email or
 * SMS changes nothing here.
 */

const clientNotificationSelect = {
  id: true,
  organisationId: true,
  recipientUserId: true,
  projectId: true,
  unitId: true,
  lifecycleId: true,
  communicationId: true,
  actionId: true,
  type: true,
  title: true,
  body: true,
  readAt: true,
  deliveryState: true,
  createdAt: true,
  project: { select: { id: true, name: true } },
} satisfies Prisma.ClientNotificationSelect;

export type ClientNotificationRecord = Prisma.ClientNotificationGetPayload<{
  select: typeof clientNotificationSelect;
}>;

/** A recipient's notifications, newest first; optionally only the unread ones. */
export function listClientNotificationsForRecipient(
  db: PrismaClient,
  recipientUserId: string,
  options: { unreadOnly?: boolean; limit?: number } = {},
) {
  return db.clientNotification.findMany({
    where: {
      recipientUserId,
      ...(options.unreadOnly ? { readAt: null } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(options.limit ? { take: options.limit } : {}),
    select: clientNotificationSelect,
  });
}

export function countUnreadClientNotifications(db: PrismaClient, recipientUserId: string) {
  return db.clientNotification.count({ where: { recipientUserId, readAt: null } });
}

export interface ClientNotificationCreateInput {
  organisationId: string;
  recipientUserId: string;
  projectId?: string | null;
  unitId?: string | null;
  lifecycleId?: string | null;
  communicationId?: string | null;
  actionId?: string | null;
  type?: ClientNotificationType;
  title: string;
  body?: string | null;
  deliveryState?: NotificationDeliveryState;
}

export function createClientNotification(db: PrismaClient, input: ClientNotificationCreateInput) {
  return db.clientNotification.create({
    data: {
      organisationId: input.organisationId,
      recipientUserId: input.recipientUserId,
      projectId: input.projectId ?? null,
      unitId: input.unitId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      communicationId: input.communicationId ?? null,
      actionId: input.actionId ?? null,
      ...(input.type ? { type: input.type } : {}),
      title: input.title,
      body: input.body ?? null,
      ...(input.deliveryState ? { deliveryState: input.deliveryState } : {}),
    },
    select: clientNotificationSelect,
  });
}

/** Mark one of a recipient's own notifications read. */
export async function markClientNotificationRead(
  db: PrismaClient,
  recipientUserId: string,
  notificationId: string,
  at: Date,
) {
  const owned = await db.clientNotification.findFirst({
    where: { id: notificationId, recipientUserId },
    select: { id: true, readAt: true },
  });
  if (!owned) {
    return null;
  }

  return db.clientNotification.update({
    where: { id: notificationId },
    data: { readAt: owned.readAt ?? at },
    select: clientNotificationSelect,
  });
}

/** Mark every one of a recipient's unread notifications read. */
export function markAllClientNotificationsRead(
  db: PrismaClient,
  recipientUserId: string,
  at: Date,
) {
  return db.clientNotification.updateMany({
    where: { recipientUserId, readAt: null },
    data: { readAt: at },
  });
}
