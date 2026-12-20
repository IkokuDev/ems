import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertEstateAnnouncementArchivable,
  assertEstateAnnouncementDetails,
  assertEstateAnnouncementPublishable,
  isEstateAnnouncementCategory,
  isEstateAnnouncementStatus,
  isEstateAnnouncementVisible,
} from "./estate-announcement";

describe("estate announcement vocabulary", () => {
  it("recognises the categories and statuses the platform stores", () => {
    expect(isEstateAnnouncementCategory("UTILITY_OUTAGE")).toBe(true);
    expect(isEstateAnnouncementCategory("SECURITY")).toBe(true);
    expect(isEstateAnnouncementCategory("SALES")).toBe(false);
    expect(isEstateAnnouncementStatus("DRAFT")).toBe(true);
    expect(isEstateAnnouncementStatus("PUBLISHED")).toBe(true);
    expect(isEstateAnnouncementStatus("CANCELLED")).toBe(false);
  });
});

describe("isEstateAnnouncementVisible", () => {
  it("shows only a published notice to residents", () => {
    expect(isEstateAnnouncementVisible("PUBLISHED")).toBe(true);
    expect(isEstateAnnouncementVisible("DRAFT")).toBe(false);
    expect(isEstateAnnouncementVisible("ARCHIVED")).toBe(false);
  });
});

describe("assertEstateAnnouncementDetails", () => {
  it("accepts a titled notice with a message", () => {
    expect(() =>
      assertEstateAnnouncementDetails({ title: "Water outage", body: "Tuesday 09:00–13:00." }),
    ).not.toThrow();
  });

  it("rejects a blank title", () => {
    expect(() => assertEstateAnnouncementDetails({ title: "  ", body: "Body" })).toThrow(
      DomainRuleError,
    );
  });

  it("rejects an empty message", () => {
    expect(() => assertEstateAnnouncementDetails({ title: "Water outage", body: "   " })).toThrow(
      DomainRuleError,
    );
  });
});

describe("estate announcement step guards", () => {
  it("publishes only a draft", () => {
    expect(() => assertEstateAnnouncementPublishable("DRAFT")).not.toThrow();
    expect(() => assertEstateAnnouncementPublishable("PUBLISHED")).toThrow(DomainRuleError);
  });

  it("archives only a published notice", () => {
    expect(() => assertEstateAnnouncementArchivable("PUBLISHED")).not.toThrow();
    expect(() => assertEstateAnnouncementArchivable("DRAFT")).toThrow(DomainRuleError);
  });
});
