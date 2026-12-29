import { describe, it, expect } from "vitest";
import { isSensitivePath, stripUrlQuery } from "../analytics";

describe("analytics privacy guards", () => {
  it("flags admin, checkout and auth-callback routes as sensitive", () => {
    expect(isSensitivePath("/admin")).toBe(true);
    expect(isSensitivePath("/admin/orders")).toBe(true);
    expect(isSensitivePath("/checkout")).toBe(true);
    expect(isSensitivePath("/auth/google/callback")).toBe(true);
    expect(isSensitivePath("/auth/google/callback?code=secret")).toBe(true);
  });

  it("does not flag public routes", () => {
    expect(isSensitivePath("/")).toBe(false);
    expect(isSensitivePath("/products")).toBe(false);
    expect(isSensitivePath("/product/crochet-bouquet")).toBe(false);
    expect(isSensitivePath("/cart")).toBe(false);
    expect(isSensitivePath("/login")).toBe(false);
    expect(isSensitivePath("/administrator")).toBe(false);
  });

  it("strips query string and hash from page_location", () => {
    expect(
      stripUrlQuery("https://infinitycraftspace.com/auth/google/callback?code=abc#x"),
    ).toBe("https://infinitycraftspace.com/auth/google/callback");
    expect(stripUrlQuery("/products?search=hoop")).toBe(
      "https://infinitycraftspace.com/products",
    );
    expect(stripUrlQuery("https://infinitycraftspace.com/")).toBe(
      "https://infinitycraftspace.com/",
    );
  });
});
