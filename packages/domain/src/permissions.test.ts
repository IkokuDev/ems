import { describe, expect, it } from "vitest";
import {
  PERMISSIONS,
  PermissionDeniedError,
  assertCan,
  can,
  isMembershipRole,
  permissionsForRole,
} from "./permissions";

describe("permission rules", () => {
  it("grants OWNER every permission", () => {
    for (const permission of PERMISSIONS) {
      expect(can("OWNER", permission)).toBe(true);
    }
  });

  it("does not allow ADMIN to delete the organisation", () => {
    expect(can("ADMIN", "organisation:delete")).toBe(false);
    expect(can("ADMIN", "organisation:update")).toBe(true);
  });

  it("restricts VIEWER to read-only permissions", () => {
    expect(can("VIEWER", "project:read")).toBe(true);
    expect(can("VIEWER", "project:create")).toBe(false);
    expect(can("VIEWER", "member:invite")).toBe(false);
  });

  it("prevents CLIENT from accessing internal finance management", () => {
    expect(can("CLIENT", "finance:manage")).toBe(false);
    expect(can("CLIENT", "portal:read")).toBe(true);
  });

  it("keeps CLIENT off the organisation-wide registers", () => {
    expect(can("CLIENT", "report:read")).toBe(false);
    expect(can("CLIENT", "document:read")).toBe(false);
    expect(can("CLIENT", "project:read")).toBe(false);
    expect(can("CLIENT", "member:read")).toBe(false);
    expect(permissionsForRole("CLIENT")).toEqual(["portal:read"]);
  });

  it("prevents CONTRACTOR from managing members or finance", () => {
    expect(can("CONTRACTOR", "site_update:create")).toBe(true);
    expect(can("CONTRACTOR", "member:invite")).toBe(false);
    expect(can("CONTRACTOR", "finance:manage")).toBe(false);
  });

  it("exposes the role's permission list", () => {
    expect(permissionsForRole("VIEWER")).toContain("document:read");
  });

  it("throws a typed error when a role lacks a permission", () => {
    expect(() => assertCan("VIEWER", "project:delete")).toThrow(PermissionDeniedError);
    expect(() => assertCan("OWNER", "project:delete")).not.toThrow();
  });

  it("validates membership role strings", () => {
    expect(isMembershipRole("MANAGER")).toBe(true);
    expect(isMembershipRole("SUPERUSER")).toBe(false);
  });
});
