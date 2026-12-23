import { describe, it, expect } from "vitest";
import { buildProductFeedParams } from "../productFeedParams";

const categories = [
  { name: "Jewellery", subcategories: [{ name: "Earrings" }, { name: "Necklaces" }] },
  { name: "Resin Art", subcategories: [] },
];
const base = { categories: [], priceRange: null, searchTerm: "", sortBy: "", customizable: false };

describe("buildProductFeedParams", () => {
  it("sends only limit when no filters are active", () => {
    expect(buildProductFeedParams({ filters: base, categories, limit: 16 })).toEqual({ limit: 16 });
  });
  it("maps search, price, sort and customizable to backend params", () => {
    expect(
      buildProductFeedParams({
        filters: { ...base, searchTerm: " diwali ", priceRange: { min: 100, max: 999 }, sortBy: "price-low-high", customizable: true },
        categories,
        limit: 16,
      }),
    ).toEqual({ limit: 16, search: "diwali", minPrice: 100, maxPrice: 999, sort: "price", customizable: "true" });
  });
  it("maps all UI sort options to allow-listed backend sort strings", () => {
    const sortOf = (sortBy) => buildProductFeedParams({ filters: { ...base, sortBy }, categories }).sort;
    expect(sortOf("price-high-low")).toBe("-price");
    expect(sortOf("name-asc")).toBe("name");
    expect(sortOf("name-desc")).toBe("-name");
    expect(sortOf("")).toBeUndefined();
    expect(sortOf("price; DROP")).toBeUndefined();
  });
  it("sends a parent category as category only", () => {
    expect(buildProductFeedParams({ filters: { ...base, categories: ["Resin Art"] }, categories }))
      .toEqual({ category: "Resin Art" });
  });
  it("sends a subcategory as category + subCategory", () => {
    expect(buildProductFeedParams({ filters: { ...base, categories: ["Earrings"] }, categories }))
      .toEqual({ category: "Jewellery", subCategory: "Earrings" });
  });
  it("omits open-ended price bounds", () => {
    expect(buildProductFeedParams({ filters: { ...base, priceRange: { min: 0, max: Infinity } }, categories }))
      .toEqual({});
  });
});
