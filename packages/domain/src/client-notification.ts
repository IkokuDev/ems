/**
 * Client notifications: a record of something a client should know about.
 *
 * The record is created now — with read/unread state — so the client event
 * model does not change when a delivery channel (email, SMS, push) is added
 * later. `deliveryState` is that future hook. The lists mirror the Prisma enums
 * in `packages/db/prisma/schema.prisma`.
 */

export const CLIENT_NOTIFICATION_TYPES = [
  "ACTION_ASSIGNED",
  "ACTION_DUE",
  "COMMUNICATION_SHARED",
  "STAGE_CHANGED",
  "DOCUMENT_REQUESTED",
  "DECISION_REQUESTED",
  "ISSUE_RESPONDED",
  "OTHER",
] as const;
export type ClientNotificationType = (typeof CLIENT_NOTIFICATION_TYPES)[number];

/**
 * Delivery state is kept for a later external channel. Until one is configured
 * every notification is NOT_APPLICABLE: the record exists, nothing is sent.
 */
export const NOTIFICATION_DELIVERY_STATES = [
  "PENDING",
  "SENT",
  "FAILED",
  "NOT_APPLICABLE",
] as const;
export type NotificationDeliveryState = (typeof NOTIFICATION_DELIVERY_STATES)[number];

export function isClientNotificationType(value: string): value is ClientNotificationType {
  return (CLIENT_NOTIFICATION_TYPES as readonly string[]).includes(value);
}

export function isNotificationDeliveryState(value: string): value is NotificationDeliveryState {
  return (NOTIFICATION_DELIVERY_STATES as readonly string[]).includes(value);
}

/** A notification is unread until it has been marked read. */
export function isNotificationUnread(notification: { readAt: Date | string | null }): boolean {
  return notification.readAt === null;
}

/** The unread count a client's portal badge shows. */
export function countUnreadNotifications(
  notifications: readonly { readAt: Date | string | null }[],
): number {
  return notifications.filter(isNotificationUnread).length;
}
