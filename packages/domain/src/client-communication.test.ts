import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertClientCommunicationAcknowledgeable,
  assertClientCommunicationApprovable,
  assertClientCommunicationEditable,
  assertClientCommunicationRevocable,
  assertClientCommunicationShareable,
  assertClientCommunicationSubmittable,
  assertDelayNoticeDetails,
  clientVisibleCommunications,
  isClientCommunicationCategory,
  isClientCommunicationChannel,
  isDelayReasonCategory,
} from "./client-communication";

describe("client communication vocabulary", () => {
  it("recognises declared categories, channels, and delay reasons", () => {
    expect(isClientCommunicationCategory("DELAY")).toBe(true);
    expect(isClientCommunicationCategory("GOSSIP")).toBe(false);
    expect(isClientCommunicationChannel("WHATSAPP")).toBe(true);
    expect(isClientCommunicationChannel("FAX")).toBe(false);
    expect(isDelayReasonCategory("WEATHER")).toBe(true);
    expect(isDelayReasonCategory("VIBES")).toBe(false);
  });
});

describe("client communication gates", () => {
  it("changes only a draft", () => {
    expect(() => assertClientCommunicationEditable("DRAFT")).not.toThrow();
    expect(() => assertClientCommunicationEditable("IN_REVIEW")).toThrow(DomainRuleError);
    expect(() => assertClientCommunicationEditable("SHARED")).toThrow(DomainRuleError);
  });

  it("sends only a draft for review", () => {
    expect(() => assertClientCommunicationSubmittable("DRAFT")).not.toThrow();
    expect(() => assertClientCommunicationSubmittable("APPROVED")).toThrow(DomainRuleError);
  });

  it("approves a draft or an in-review communication", () => {
    expect(() => assertClientCommunicationApprovable("DRAFT")).not.toThrow();
    expect(() => assertClientCommunicationApprovable("IN_REVIEW")).not.toThrow();
    expect(() => assertClientCommunicationApprovable("SHARED")).toThrow(DomainRuleError);
  });

  it("shares only an approved communication", () => {
    expect(() => assertClientCommunicationShareable("APPROVED")).not.toThrow();
    expect(() => assertClientCommunicationShareable("DRAFT")).toThrow(DomainRuleError);
    expect(() => assertClientCommunicationShareable("IN_REVIEW")).toThrow(DomainRuleError);
  });

  it("revokes only a shared communication", () => {
    expect(() => assertClientCommunicationRevocable("SHARED")).not.toThrow();
    expect(() => assertClientCommunicationRevocable("APPROVED")).toThrow(DomainRuleError);
  });
});

describe("assertClientCommunicationAcknowledgeable", () => {
  it("accepts a shared communication that asks to be acknowledged", () => {
    expect(() =>
      assertClientCommunicationAcknowledgeable({
        requiresAcknowledgement: true,
        status: "SHARED",
        acknowledgedAt: null,
      }),
    ).not.toThrow();
  });

  it("refuses one that does not ask", () => {
    expect(() =>
      assertClientCommunicationAcknowledgeable({
        requiresAcknowledgement: false,
        status: "SHARED",
        acknowledgedAt: null,
      }),
    ).toThrow(DomainRuleError);
  });

  it("refuses one that has not been shared", () => {
    expect(() =>
      assertClientCommunicationAcknowledgeable({
        requiresAcknowledgement: true,
        status: "APPROVED",
        acknowledgedAt: null,
      }),
    ).toThrow(DomainRuleError);
  });

  it("refuses a second acknowledgement", () => {
    expect(() =>
      assertClientCommunicationAcknowledgeable({
        requiresAcknowledgement: true,
        status: "SHARED",
        acknowledgedAt: new Date("2026-12-20T09:00:00Z"),
      }),
    ).toThrow(DomainRuleError);
  });
});

describe("assertDelayNoticeDetails", () => {
  it("ignores non-delay communications", () => {
    expect(() =>
      assertDelayNoticeDetails("PROGRESS", {
        originalCommitmentDate: null,
        revisedCommitmentDate: null,
        delayReason: null,
      }),
    ).not.toThrow();
  });

  it("requires both dates and a reason on a delay", () => {
    expect(() =>
      assertDelayNoticeDetails("DELAY", {
        originalCommitmentDate: "2026-06-01",
        revisedCommitmentDate: "2026-07-01",
        delayReason: "MATERIALS",
      }),
    ).not.toThrow();

    expect(() =>
      assertDelayNoticeDetails("DELAY", {
        originalCommitmentDate: null,
        revisedCommitmentDate: "2026-07-01",
        delayReason: "MATERIALS",
      }),
    ).toThrow(DomainRuleError);

    expect(() =>
      assertDelayNoticeDetails("DELAY", {
        originalCommitmentDate: "2026-06-01",
        revisedCommitmentDate: null,
        delayReason: "MATERIALS",
      }),
    ).toThrow(DomainRuleError);

    expect(() =>
      assertDelayNoticeDetails("DELAY", {
        originalCommitmentDate: "2026-06-01",
        revisedCommitmentDate: "2026-07-01",
        delayReason: null,
      }),
    ).toThrow(DomainRuleError);
  });

  it("refuses a revised date earlier than the one it replaces", () => {
    expect(() =>
      assertDelayNoticeDetails("DELAY", {
        originalCommitmentDate: "2026-07-01",
        revisedCommitmentDate: "2026-06-01",
        delayReason: "WEATHER",
      }),
    ).toThrow(DomainRuleError);
  });
});

describe("clientVisibleCommunications", () => {
  it("shows only shared, client-marked communications", () => {
    const communications = [
      { id: "a", status: "SHARED", visibility: "CLIENT" },
      { id: "b", status: "SHARED", visibility: "INTERNAL" },
      { id: "c", status: "DRAFT", visibility: "CLIENT" },
      { id: "d", status: "APPROVED", visibility: "CLIENT" },
      { id: "e", status: "REVOKED", visibility: "CLIENT" },
    ];

    expect(clientVisibleCommunications(communications).map((entry) => entry.id)).toEqual(["a"]);
  });
});
