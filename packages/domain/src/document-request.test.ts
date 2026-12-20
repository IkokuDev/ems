import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertDocumentRequestTransition,
  canTransitionDocumentRequest,
  isDocumentRequestOpen,
  isDocumentRequestStatus,
} from "./document-request";

describe("document request status", () => {
  it("recognises declared statuses", () => {
    expect(isDocumentRequestStatus("UNDER_REVIEW")).toBe(true);
    expect(isDocumentRequestStatus("PENDING")).toBe(false);
  });

  it("treats everything but accepted and cancelled as open", () => {
    expect(isDocumentRequestOpen("REQUESTED")).toBe(true);
    expect(isDocumentRequestOpen("SUBMITTED")).toBe(true);
    expect(isDocumentRequestOpen("UNDER_REVIEW")).toBe(true);
    expect(isDocumentRequestOpen("REJECTED")).toBe(true);
    expect(isDocumentRequestOpen("ACCEPTED")).toBe(false);
    expect(isDocumentRequestOpen("CANCELLED")).toBe(false);
  });
});

describe("document request transitions", () => {
  it("walks request → submitted → review → accepted", () => {
    expect(canTransitionDocumentRequest("REQUESTED", "SUBMITTED")).toBe(true);
    expect(canTransitionDocumentRequest("SUBMITTED", "UNDER_REVIEW")).toBe(true);
    expect(canTransitionDocumentRequest("UNDER_REVIEW", "ACCEPTED")).toBe(true);
  });

  it("lets a rejected request be answered again", () => {
    expect(canTransitionDocumentRequest("REJECTED", "SUBMITTED")).toBe(true);
  });

  it("lets an open request be cancelled", () => {
    expect(canTransitionDocumentRequest("REQUESTED", "CANCELLED")).toBe(true);
    expect(canTransitionDocumentRequest("SUBMITTED", "CANCELLED")).toBe(true);
  });

  it("never leaves a settled request", () => {
    expect(canTransitionDocumentRequest("ACCEPTED", "SUBMITTED")).toBe(false);
    expect(canTransitionDocumentRequest("CANCELLED", "SUBMITTED")).toBe(false);
  });
});

describe("assertDocumentRequestTransition", () => {
  it("accepts a permitted move", () => {
    expect(() => assertDocumentRequestTransition("REQUESTED", "SUBMITTED")).not.toThrow();
  });

  it("rejects an unknown status", () => {
    expect(() => assertDocumentRequestTransition("REQUESTED", "NOPE")).toThrow(DomainRuleError);
  });

  it("rejects a disallowed move", () => {
    expect(() => assertDocumentRequestTransition("REQUESTED", "ACCEPTED")).toThrow(DomainRuleError);
  });
});
