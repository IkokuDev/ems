import { describe, expect, it } from "vitest";
import { TenantIsolationError, assertSameOrganisation, resolveMembership } from "./tenancy";

const memberships = [
  { organisationId: "org_a", role: "OWNER" as const },
  { organisationId: "org_b", role: "VIEWER" as const },
];

describe("tenant isolation", () => {
  it("resolves the membership for the requested organisation", () => {
    const membership = resolveMembership(memberships, "org_b");
    expect(membership.role).toBe("VIEWER");
  });

  it("rejects an organisation the caller does not belong to", () => {
    expect(() => resolveMembership(memberships, "org_other")).toThrow(TenantIsolationError);
  });

  it("passes when both records share an organisation", () => {
    expect(() => assertSameOrganisation("org_a", "org_a")).not.toThrow();
  });

  it("rejects cross-organisation reads and mutations", () => {
    expect(() => assertSameOrganisation("org_a", "org_b")).toThrow(TenantIsolationError);
  });
});
