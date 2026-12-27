import { describe, it, expect } from "vitest";
import { extractProductLinkSlugs, findDeadProductLinks, deadProductLinkWarning, productPath } from "../productLink";

describe("extractProductLinkSlugs", () => {
  it("finds product slugs in markdown, plain text and full URLs, de-duplicated", () => {
    const text = "[Shop](/product/crochet-bouquet) or https://infinitycraftspace.com/product/resin-tray, again /product/crochet-bouquet";
    expect(extractProductLinkSlugs(text)).toEqual(["crochet-bouquet", "resin-tray"]);
  });

  it("ignores category and external links", () => {
    expect(extractProductLinkSlugs("[All](/products) [Cat](/products?category=Resin) https://example.com/x")).toEqual([]);
    expect(extractProductLinkSlugs("")).toEqual([]);
    expect(extractProductLinkSlugs(null)).toEqual([]);
  });
});

describe("findDeadProductLinks", () => {
  it("returns only slugs the lookup cannot verify", async () => {
    const lookup = async (slug) => slug === "resin-tray";
    await expect(findDeadProductLinks("/product/crochet-bouquet /product/resin-tray", lookup)).resolves.toEqual([
      "crochet-bouquet",
    ]);
  });

  it("treats lookup failures as unverified (warn, never block)", async () => {
    const lookup = async () => { throw new Error("offline"); };
    await expect(findDeadProductLinks("/product/anything", lookup)).resolves.toEqual(["anything"]);
  });
});

describe("deadProductLinkWarning", () => {
  it("is empty when all links are fine and names the dead ones otherwise", () => {
    expect(deadProductLinkWarning([])).toBe("");
    expect(deadProductLinkWarning(["crochet-bouquet"])).toContain("/product/crochet-bouquet");
  });
});

describe("productPath", () => {
  it("prefers the slug and falls back to the id", () => {
    expect(productPath({ slug: "resin-tray", _id: "abc123" })).toBe("/product/resin-tray");
    expect(productPath({ _id: "abc123" })).toBe("/product/abc123");
    expect(productPath({ slug: "", _id: "abc123" })).toBe("/product/abc123");
  });
});
