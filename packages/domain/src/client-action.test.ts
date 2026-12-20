import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertClientActionCancellable,
  assertClientActionCompletable,
  clientVisibleActions,
  isClientActionOpen,
  isClientActionStatus,
  isClientActionType,
  openClientActions,
} from "./client-action";

describe("client action vocabulary", () => {
  it("recognises declared types and statuses", () => {
    expect(isClientActionType("DOCUMENT_UPLOAD")).toBe(true);
    expect(isClientActionType("SOMETHING_ELSE")).toBe(false);
    expect(isClientActionStatus("IN_PROGRESS")).toBe(true);
    expect(isClientActionStatus("PENDING")).toBe(false);
  });

  it("treats open and in-progress as outstanding", () => {
    expect(isClientActionOpen("OPEN")).toBe(true);
    expect(isClientActionOpen("IN_PROGRESS")).toBe(true);
    expect(isClientActionOpen("COMPLETE")).toBe(false);
    expect(isClientActionOpen("CANCELLED")).toBe(false);
  });
});

describe("client action gates", () => {
  it("completes only an outstanding action", () => {
    expect(() => assertClientActionCompletable("OPEN")).not.toThrow();
    expect(() => assertClientActionCompletable("IN_PROGRESS")).not.toThrow();
    expect(() => assertClientActionCompletable("COMPLETE")).toThrow(DomainRuleError);
    expect(() => assertClientActionCompletable("CANCELLED")).toThrow(DomainRuleError);
  });

  it("cancels anything but a completed action", () => {
    expect(() => assertClientActionCancellable("OPEN")).not.toThrow();
    expect(() => assertClientActionCancellable("IN_PROGRESS")).not.toThrow();
    expect(() => assertClientActionCancellable("COMPLETE")).toThrow(DomainRuleError);
    expect(() => assertClientActionCancellable("CANCELLED")).toThrow(DomainRuleError);
  });
});

describe("client action visibility", () => {
  const actions = [
    { id: "a", visibility: "CLIENT", status: "OPEN" },
    { id: "b", visibility: "CLIENT", status: "COMPLETE" },
    { id: "c", visibility: "CLIENT", status: "CANCELLED" },
    { id: "d", visibility: "INTERNAL", status: "OPEN" },
    { id: "e", visibility: "CLIENT", status: "IN_PROGRESS" },
  ];

  it("shows only client-marked, non-cancelled actions", () => {
    expect(clientVisibleActions(actions).map((action) => action.id)).toEqual(["a", "b", "e"]);
  });

  it("narrows the action centre to the outstanding work", () => {
    expect(openClientActions(actions).map((action) => action.id)).toEqual(["a", "e"]);
  });
});
