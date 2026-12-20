import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertEnquiryConvertible,
  assertEnquiryDetails,
  assertEnquiryStatusTransition,
  canTransitionEnquiryStatus,
  isEnquiryOpen,
  isEnquirySource,
  isEnquiryStatus,
  isTerminalEnquiryStatus,
} from "./enquiry";

describe("enquiry vocabulary", () => {
  it("recognises declared sources and statuses", () => {
    expect(isEnquirySource("WALK_IN")).toBe(true);
    expect(isEnquirySource("TIKTOK")).toBe(false);
    expect(isEnquiryStatus("QUALIFYING")).toBe(true);
    expect(isEnquiryStatus("OPEN")).toBe(false);
  });

  it("distinguishes open from terminal enquiries", () => {
    expect(isEnquiryOpen("NEW")).toBe(true);
    expect(isEnquiryOpen("QUALIFIED")).toBe(true);
    expect(isEnquiryOpen("CONVERTED")).toBe(false);
    expect(isTerminalEnquiryStatus("CONVERTED")).toBe(true);
    expect(isTerminalEnquiryStatus("ARCHIVED")).toBe(true);
    expect(isTerminalEnquiryStatus("NEW")).toBe(false);
  });
});

describe("enquiry status transitions", () => {
  it("advances a fresh lead to qualification", () => {
    expect(canTransitionEnquiryStatus("NEW", "QUALIFYING")).toBe(true);
    expect(() => assertEnquiryStatusTransition("NEW", "QUALIFYING")).not.toThrow();
  });

  it("refuses a move the journey does not allow", () => {
    expect(canTransitionEnquiryStatus("NEW", "CONVERTED")).toBe(false);
    expect(() => assertEnquiryStatusTransition("NEW", "CONVERTED")).toThrow(DomainRuleError);
  });

  it("refuses a no-op change", () => {
    expect(() => assertEnquiryStatusTransition("NEW", "NEW")).toThrow(DomainRuleError);
  });

  it("refuses an unknown status", () => {
    expect(() => assertEnquiryStatusTransition("NEW", "MAYBE")).toThrow(DomainRuleError);
  });

  it("lets a lost enquiry be picked back up", () => {
    expect(canTransitionEnquiryStatus("LOST", "QUALIFYING")).toBe(true);
  });

  it("cannot leave a converted or archived enquiry", () => {
    expect(canTransitionEnquiryStatus("CONVERTED", "QUALIFYING")).toBe(false);
    expect(canTransitionEnquiryStatus("ARCHIVED", "NEW")).toBe(false);
  });
});

describe("assertEnquiryDetails", () => {
  it("accepts a well-formed budget range", () => {
    expect(() =>
      assertEnquiryDetails({ budgetMinAmount: 100, budgetMaxAmount: 200 }),
    ).not.toThrow();
  });

  it("accepts a single-figure budget", () => {
    expect(() => assertEnquiryDetails({ budgetMinAmount: 100 })).not.toThrow();
    expect(() => assertEnquiryDetails({ budgetMaxAmount: 200 })).not.toThrow();
  });

  it("rejects a negative budget", () => {
    expect(() => assertEnquiryDetails({ budgetMinAmount: -1 })).toThrow(DomainRuleError);
    expect(() => assertEnquiryDetails({ budgetMaxAmount: -1 })).toThrow(DomainRuleError);
  });

  it("rejects a range whose top is below the bottom", () => {
    expect(() => assertEnquiryDetails({ budgetMinAmount: 200, budgetMaxAmount: 100 })).toThrow(
      DomainRuleError,
    );
  });
});

describe("assertEnquiryConvertible", () => {
  it("converts only a qualified enquiry", () => {
    expect(() => assertEnquiryConvertible("QUALIFIED")).not.toThrow();
    expect(() => assertEnquiryConvertible("NEW")).toThrow(DomainRuleError);
    expect(() => assertEnquiryConvertible("CONVERTED")).toThrow(DomainRuleError);
  });
});
