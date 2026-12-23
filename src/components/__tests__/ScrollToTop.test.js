import { describe, it, expect } from "vitest";
import { resolveScrollAction } from "../ScrollToTop";

const loc = (pathname, search = "", hash = "") => ({ pathname, search, hash });

describe("resolveScrollAction", () => {
  it("leaves scroll alone on first load, honours a hash", () => {
    expect(
      resolveScrollAction({ navType: "POP", prev: null, next: loc("/") }),
    ).toEqual({ type: "none" });
    expect(
      resolveScrollAction({
        navType: "POP",
        prev: null,
        next: loc("/", "", "#story"),
      }),
    ).toEqual({ type: "hash" });
  });

  it("scrolls to top on PUSH/REPLACE to a new page", () => {
    for (const navType of ["PUSH", "REPLACE"]) {
      expect(
        resolveScrollAction({
          navType,
          prev: loc("/products"),
          next: loc("/product/abc"),
          savedY: 1200,
        }),
      ).toEqual({ type: "top" });
    }
  });

  it("restores the saved position on POP (Back to listing)", () => {
    expect(
      resolveScrollAction({
        navType: "POP",
        prev: loc("/product/abc"),
        next: loc("/products"),
        savedY: 2400,
      }),
    ).toEqual({ type: "restore", y: 2400 });
  });

  it("falls back to top on POP with nothing saved", () => {
    expect(
      resolveScrollAction({
        navType: "POP",
        prev: loc("/product/abc"),
        next: loc("/products"),
        savedY: undefined,
      }),
    ).toEqual({ type: "top" });
  });

  it("does not scroll on search-only PUSH/REPLACE (filters, tags)", () => {
    for (const navType of ["PUSH", "REPLACE"]) {
      expect(
        resolveScrollAction({
          navType,
          prev: loc("/products"),
          next: loc("/products", "?category=beads"),
          savedY: 800,
        }),
      ).toEqual({ type: "none" });
    }
  });

  it("restores on POP between search-only entries", () => {
    expect(
      resolveScrollAction({
        navType: "POP",
        prev: loc("/products", "?category=beads"),
        next: loc("/products"),
        savedY: 800,
      }),
    ).toEqual({ type: "restore", y: 800 });
  });

  it("scrolls to top when PUSHing the exact same URL (logo on home)", () => {
    expect(
      resolveScrollAction({
        navType: "PUSH",
        prev: loc("/"),
        next: loc("/"),
        savedY: 3000,
      }),
    ).toEqual({ type: "top" });
  });

  it("prefers the anchor on PUSH with hash, saved position on POP", () => {
    expect(
      resolveScrollAction({
        navType: "PUSH",
        prev: loc("/products"),
        next: loc("/", "", "#story"),
        savedY: undefined,
      }),
    ).toEqual({ type: "hash" });
    expect(
      resolveScrollAction({
        navType: "POP",
        prev: loc("/products"),
        next: loc("/", "", "#story"),
        savedY: 1500,
      }),
    ).toEqual({ type: "restore", y: 1500 });
    expect(
      resolveScrollAction({
        navType: "POP",
        prev: loc("/products"),
        next: loc("/", "", "#story"),
        savedY: undefined,
      }),
    ).toEqual({ type: "hash" });
  });
});
