import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  INVITATION_TTL_DAYS,
  assertCanInviteRole,
  assertInvitableRole,
  effectiveInvitationStatus,
  invitationExpiresAt,
  isInvitableRole,
  isInvitationUsable,
} from "./invitation";

const NOW = new Date("2026-12-18T09:00:00.000Z");
const inDays = (days: number): Date => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);

describe("invitable roles", () => {
  it("never offers ownership through an invitation", () => {
    expect(isInvitableRole("OWNER")).toBe(false);
    expect(() => assertInvitableRole("OWNER")).toThrow(DomainRuleError);
    expect(isInvitableRole("ADMIN")).toBe(true);
  });

  it("cannot be used to bypass role assignment rules", () => {
    expect(() => assertCanInviteRole("ADMIN", "OWNER")).toThrow(DomainRuleError);
    expect(() => assertCanInviteRole("ADMIN", "ADMIN")).toThrow(DomainRuleError);
    expect(() => assertCanInviteRole("ADMIN", "MANAGER")).not.toThrow();
    expect(() => assertCanInviteRole("MANAGER", "ADMIN")).toThrow(DomainRuleError);
    expect(() => assertCanInviteRole("MEMBER", "VIEWER")).toThrow(DomainRuleError);
  });
});

describe("invitation expiry", () => {
  it("defaults to a fourteen day lifetime", () => {
    expect(INVITATION_TTL_DAYS).toBe(14);
    expect(invitationExpiresAt(NOW).getTime()).toBe(inDays(14).getTime());
  });

  it("honours a custom lifetime", () => {
    expect(invitationExpiresAt(NOW, 1).getTime()).toBe(inDays(1).getTime());
  });

  it("is usable only while pending and unexpired", () => {
    expect(isInvitationUsable({ status: "PENDING", expiresAt: inDays(1) }, NOW)).toBe(true);
    expect(isInvitationUsable({ status: "PENDING", expiresAt: inDays(-1) }, NOW)).toBe(false);
    expect(isInvitationUsable({ status: "REVOKED", expiresAt: inDays(1) }, NOW)).toBe(false);
    expect(isInvitationUsable({ status: "ACCEPTED", expiresAt: inDays(1) }, NOW)).toBe(false);
  });

  it("reports EXPIRED for a pending invitation past its deadline", () => {
    expect(effectiveInvitationStatus({ status: "PENDING", expiresAt: inDays(-1) }, NOW)).toBe(
      "EXPIRED",
    );
    expect(effectiveInvitationStatus({ status: "PENDING", expiresAt: inDays(1) }, NOW)).toBe(
      "PENDING",
    );
    expect(effectiveInvitationStatus({ status: "ACCEPTED", expiresAt: inDays(-1) }, NOW)).toBe(
      "ACCEPTED",
    );
  });
});
