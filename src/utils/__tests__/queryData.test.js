import { describe, it, expect } from "vitest";
import { asArray, infinitePages, flattenInfinitePages, findCachedProduct } from "../queryData";

describe("queryData guards", () => {
  it("treats non-array pages (page-count number) as no infinite pages", () => {
    // Regression 2026-12-29: getProducts cache is { products, pages: 3 }.
    // PDP preview did data.pages.map(...) and crashed every View Details tap.
    expect(infinitePages({ products: [{ _id: "1" }], page: 1, pages: 3, total: 40 })).toEqual([]);
    expect(flattenInfinitePages({ pages: 3 }, "products")).toEqual([]);
    expect(infinitePages(null)).toEqual([]);
    expect(infinitePages({ pages: "3" })).toEqual([]);
    expect(asArray("nope")).toEqual([]);
  });

  it("flattens real infinite-query pages and skips malformed page payloads", () => {
    const data = { pages: [{ products: [{ _id: "1" }] }, { products: "bad" }, null, { products: [{ _id: "2" }] }] };
    expect(flattenInfinitePages(data, "products").map((p) => p._id)).toEqual(["1", "2"]);
  });

  it("findCachedProduct survives pages-as-number and still finds the product", () => {
    const queries = {
      getProducts: { data: { products: [{ _id: "abc", slug: "mullai" }], page: 1, pages: 5, total: 82 } },
      blog: { data: { posts: [], pages: 2 } },
      stats: { data: { productCount: 82 } },
    };
    expect(findCachedProduct(queries, "mullai")?._id).toBe("abc");
    expect(findCachedProduct(queries, "missing")).toBeNull();
  });

  it("findCachedProduct reads infinite feed and bare arrays, ignores junk shapes", () => {
    const queries = {
      feed: { data: { pages: [{ products: [{ _id: "1", slug: "one" }] }, { products: [{ _id: "2", slug: "two" }] }] } },
      reco: { data: [{ _id: "3", slug: "three" }] },
      junk: { data: { pages: 9, products: "nope" } },
      empty: {},
    };
    expect(findCachedProduct(queries, "two")?._id).toBe("2");
    expect(findCachedProduct(queries, "three")?._id).toBe("3");
    expect(findCachedProduct(null, "two")).toBeNull();
    expect(findCachedProduct(queries, null)).toBeNull();
  });
});
