import { describe, expect, it } from "vitest";
import { MAX_SLUG_LENGTH, normaliseEmail, normaliseOptionalText, slugify } from "./text";

describe("slugify", () => {
  it("lowercases and replaces runs of non-alphanumerics with a single dash", () => {
    expect(slugify("Marine Drive Estate (Phase 2)")).toBe("marine-drive-estate-phase-2");
  });

  it("strips diacritics instead of dropping the letter", () => {
    expect(slugify("Lekki Résidences")).toBe("lekki-residences");
  });

  it("trims leading and trailing dashes", () => {
    expect(slugify("  --Aberdeen Heights--  ")).toBe("aberdeen-heights");
  });

  it("returns an empty string when nothing usable remains", () => {
    expect(slugify("!!!")).toBe("");
  });

  it("caps the slug length and never ends on a dash", () => {
    const slug = slugify("a".repeat(MAX_SLUG_LENGTH) + " trailing words here");
    expect(slug.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("normaliseEmail", () => {
  it("trims and lowercases", () => {
    expect(normaliseEmail("  Owner@Example.COM ")).toBe("owner@example.com");
  });
});

describe("normaliseOptionalText", () => {
  it("returns null for null, undefined, and blank input", () => {
    expect(normaliseOptionalText(null)).toBeNull();
    expect(normaliseOptionalText(undefined)).toBeNull();
    expect(normaliseOptionalText("   ")).toBeNull();
  });

  it("collapses internal whitespace", () => {
    expect(normaliseOptionalText("  Lekki   Phase\n1  ")).toBe("Lekki Phase 1");
  });
});
