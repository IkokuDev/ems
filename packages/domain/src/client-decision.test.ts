import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertClientDecisionAcknowledgeable,
  assertClientDecisionEditable,
  assertClientDecisionPublishable,
  assertClientDecisionRespondable,
  assertClientDecisionWithdrawable,
  clientVisibleDecisions,
  isClientDecisionExpired,
  isClientDecisionStatus,
  isClientDecisionType,
} from "./client-decision";

describe("client decision vocabulary", () => {
  it("recognises declared types and statuses", () => {
    expect(isClientDecisionType("FINISH_SELECTION")).toBe(true);
    expect(isClientDecisionType("MOOD")).toBe(false);
    expect(isClientDecisionStatus("AWAITING_RESPONSE")).toBe(true);
    expect(isClientDecisionStatus("SHARED")).toBe(false);
  });
});

describe("client decision gates", () => {
  it("changes only a draft", () => {
    expect(() => assertClientDecisionEditable("DRAFT")).not.toThrow();
    expect(() => assertClientDecisionEditable("AWAITING_RESPONSE")).toThrow(DomainRuleError);
  });

  it("publishes only a draft", () => {
    expect(() => assertClientDecisionPublishable("DRAFT")).not.toThrow();
    expect(() => assertClientDecisionPublishable("APPROVED")).toThrow(DomainRuleError);
  });

  it("withdraws a draft or awaiting decision", () => {
    expect(() => assertClientDecisionWithdrawable("DRAFT")).not.toThrow();
    expect(() => assertClientDecisionWithdrawable("AWAITING_RESPONSE")).not.toThrow();
    expect(() => assertClientDecisionWithdrawable("APPROVED")).toThrow(DomainRuleError);
  });

  it("answers only an awaiting decision", () => {
    expect(() => assertClientDecisionRespondable("AWAITING_RESPONSE")).not.toThrow();
    expect(() => assertClientDecisionRespondable("DRAFT")).toThrow(DomainRuleError);
    expect(() => assertClientDecisionRespondable("EXPIRED")).toThrow(DomainRuleError);
  });

  it("acknowledges the cost and schedule only once a decision is answered", () => {
    expect(() => assertClientDecisionAcknowledgeable("APPROVED", null)).not.toThrow();
    expect(() => assertClientDecisionAcknowledgeable("REJECTED", null)).not.toThrow();
    expect(() => assertClientDecisionAcknowledgeable("AWAITING_RESPONSE", null)).toThrow(
      DomainRuleError,
    );
  });

  it("refuses a second acknowledgement", () => {
    expect(() =>
      assertClientDecisionAcknowledgeable("APPROVED", new Date("2026-01-01T00:00:00Z")),
    ).toThrow(DomainRuleError);
  });
});

describe("isClientDecisionExpired", () => {
  const now = new Date("2026-12-20T12:00:00Z");

  it("expires an awaiting decision whose date has passed", () => {
    expect(isClientDecisionExpired("2026-12-19T00:00:00Z", "AWAITING_RESPONSE", now)).toBe(true);
    expect(isClientDecisionExpired("2026-12-21T00:00:00Z", "AWAITING_RESPONSE", now)).toBe(false);
  });

  it("never expires an answered decision", () => {
    expect(isClientDecisionExpired("2026-12-19T00:00:00Z", "APPROVED", now)).toBe(false);
  });

  it("treats an absent date as never expiring", () => {
    expect(isClientDecisionExpired(null, "AWAITING_RESPONSE", now)).toBe(false);
  });
});

describe("clientVisibleDecisions", () => {
  it("shows only client-marked decisions that have been made available", () => {
    const decisions = [
      { id: "a", visibility: "CLIENT", status: "DRAFT" },
      { id: "b", visibility: "CLIENT", status: "AWAITING_RESPONSE" },
      { id: "c", visibility: "INTERNAL", status: "AWAITING_RESPONSE" },
      { id: "d", visibility: "CLIENT", status: "APPROVED" },
      { id: "e", visibility: "CLIENT", status: "WITHDRAWN" },
    ];

    expect(clientVisibleDecisions(decisions).map((decision) => decision.id)).toEqual(["b", "d"]);
  });
});
