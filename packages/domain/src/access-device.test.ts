import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertAccessDeviceDetails,
  assertAccessDeviceIssuable,
  assertAccessDeviceReturnable,
  isAccessDeviceKind,
} from "./access-device";

describe("isAccessDeviceKind", () => {
  it("recognises the kinds the platform stores", () => {
    expect(isAccessDeviceKind("KEY")).toBe(true);
    expect(isAccessDeviceKind("FOB")).toBe(true);
    expect(isAccessDeviceKind("REMOTE")).toBe(true);
    expect(isAccessDeviceKind("TOKEN")).toBe(false);
  });
});

describe("assertAccessDeviceDetails", () => {
  it("accepts a labelled device of a known kind", () => {
    expect(() => assertAccessDeviceDetails({ label: "Front door key", kind: "KEY" })).not.toThrow();
  });

  it("rejects a blank label", () => {
    expect(() => assertAccessDeviceDetails({ label: "  ", kind: "KEY" })).toThrow(DomainRuleError);
  });
});

describe("access device guards", () => {
  it("issues only an unissued device", () => {
    expect(() => assertAccessDeviceIssuable(null)).not.toThrow();
    expect(() => assertAccessDeviceIssuable(new Date())).toThrow(DomainRuleError);
  });

  it("returns only an issued, unreturned device", () => {
    expect(() =>
      assertAccessDeviceReturnable({ issuedAt: new Date(), returnedAt: null }),
    ).not.toThrow();
    expect(() => assertAccessDeviceReturnable({ issuedAt: null, returnedAt: null })).toThrow(
      DomainRuleError,
    );
    expect(() =>
      assertAccessDeviceReturnable({ issuedAt: new Date(), returnedAt: new Date() }),
    ).toThrow(DomainRuleError);
  });
});
