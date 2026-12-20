import { describe, expect, it } from "vitest";
import {
  countUnreadNotifications,
  isClientNotificationType,
  isNotificationDeliveryState,
  isNotificationUnread,
} from "./client-notification";

describe("client notification vocabulary", () => {
  it("recognises declared types and delivery states", () => {
    expect(isClientNotificationType("COMMUNICATION_SHARED")).toBe(true);
    expect(isClientNotificationType("SPAM")).toBe(false);
    expect(isNotificationDeliveryState("NOT_APPLICABLE")).toBe(true);
    expect(isNotificationDeliveryState("QUEUED")).toBe(false);
  });
});

describe("notification read state", () => {
  it("treats a null readAt as unread", () => {
    expect(isNotificationUnread({ readAt: null })).toBe(true);
    expect(isNotificationUnread({ readAt: new Date("2026-12-20T09:00:00Z") })).toBe(false);
  });

  it("counts only the unread notifications", () => {
    expect(
      countUnreadNotifications([
        { readAt: null },
        { readAt: new Date("2026-12-20T09:00:00Z") },
        { readAt: null },
      ]),
    ).toBe(2);
    expect(countUnreadNotifications([])).toBe(0);
  });
});
