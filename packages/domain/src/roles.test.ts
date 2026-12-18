import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertCanAssignRole,
  assertCanManageMember,
  assertOwnerRemains,
  assignableRolesFor,
  canAssignRole,
  canManageMember,
} from "./roles";

describe("role assignment", () => {
  it("lets an OWNER grant every role, including OWNER", () => {
    expect(assignableRolesFor("OWNER")).toContain("OWNER");
    expect(assignableRolesFor("OWNER")).toContain("ADMIN");
  });

  it("stops an ADMIN from minting an OWNER", () => {
    expect(canAssignRole("ADMIN", "OWNER")).toBe(false);
    expect(canAssignRole("ADMIN", "MANAGER")).toBe(true);
  });

  it("limits a MANAGER to ordinary members", () => {
    expect(canAssignRole("MANAGER", "MEMBER")).toBe(true);
    expect(canAssignRole("MANAGER", "ADMIN")).toBe(false);
  });

  it("gives read-only and client roles nothing to grant", () => {
    expect(assignableRolesFor("VIEWER")).toEqual([]);
    expect(assignableRolesFor("CLIENT")).toEqual([]);
    expect(assignableRolesFor("CONTRACTOR")).toEqual([]);
    expect(assignableRolesFor("MEMBER")).toEqual([]);
  });

  it("throws a typed error for a disallowed grant", () => {
    expect(() => assertCanAssignRole("ADMIN", "OWNER")).toThrow(DomainRuleError);
    expect(() => assertCanAssignRole("OWNER", "ADMIN")).not.toThrow();
  });
});

describe("member management", () => {
  it("lets an OWNER manage everyone but nobody manage an OWNER", () => {
    expect(canManageMember("OWNER", "OWNER")).toBe(true);
    expect(canManageMember("ADMIN", "OWNER")).toBe(false);
    expect(canManageMember("MANAGER", "OWNER")).toBe(false);
  });

  it("lets an ADMIN manage anyone except an OWNER", () => {
    expect(canManageMember("ADMIN", "ADMIN")).toBe(true);
    expect(canManageMember("ADMIN", "MANAGER")).toBe(true);
  });

  it("limits a MANAGER to ordinary members", () => {
    expect(canManageMember("MANAGER", "MEMBER")).toBe(true);
    expect(canManageMember("MANAGER", "CONTRACTOR")).toBe(true);
    expect(canManageMember("MANAGER", "ADMIN")).toBe(false);
  });

  it("gives ordinary roles no management rights", () => {
    expect(canManageMember("MEMBER", "MEMBER")).toBe(false);
    expect(canManageMember("VIEWER", "MEMBER")).toBe(false);
  });

  it("throws a typed error for a disallowed change", () => {
    expect(() => assertCanManageMember("MANAGER", "ADMIN")).toThrow(DomainRuleError);
    expect(() => assertCanManageMember("ADMIN", "MEMBER")).not.toThrow();
  });
});

describe("owner invariant", () => {
  it("requires at least one remaining owner", () => {
    expect(() => assertOwnerRemains(1)).not.toThrow();
    expect(() => assertOwnerRemains(0)).toThrow(DomainRuleError);
  });
});
