import { describe, it, expect } from "vitest";
import { getUpcomingFestival, getNewYearBanner, nextOccurrence, nthWeekdayOfMonth, COMPUTABLE_FESTIVALS, DATED_FESTIVALS } from "../festivals";
import { slugifyCategory, categoryPath, resolveCategorySlug } from "../categorySlug";
import { dampedOffset, pullProgress, shouldTrigger, canStartPull, PTR_THRESHOLD, PTR_MAX_PULL } from "../pullToRefresh";
import { sanitiseRecentlyViewed, mergeLiveProduct, shouldPruneRecentlyViewed } from "../recentlyViewed";

describe("festival dates", () => {
  it("computes nth-weekday festivals for any year", () => {
    // Mother's Day: 2nd Sunday of May — 2026-05-10, 2027-05-09
    expect(nthWeekdayOfMonth(2026, 4, 0, 2).getDate()).toBe(10);
    expect(nthWeekdayOfMonth(2027, 4, 0, 2).getDate()).toBe(9);
    // Father's Day: 3rd Sunday of June — 2027-06-20
    expect(nthWeekdayOfMonth(2027, 5, 0, 3).getDate()).toBe(20);
  });

  it("rolls fixed dates over to next year instead of going stale", () => {
    const christmas = COMPUTABLE_FESTIVALS.find((f) => f.name === "Christmas");
    const after = nextOccurrence(christmas, new Date(2026, 11, 26));
    expect(after.date.getFullYear()).toBe(2027);
    expect(after.date.getMonth()).toBe(11);
    expect(after.date.getDate()).toBe(25);
  });

  it("counts the festival day itself as days=0 (today)", () => {
    const f = getUpcomingFestival(new Date(2026, 11, 25, 18, 30));
    expect(f.name).toBe("Christmas");
    expect(f.days).toBe(0);
  });

  it("shows New Year right after Christmas (the old 2026 table went blank)", () => {
    const f = getUpcomingFestival(new Date(2026, 11, 27));
    expect(f.name).toBe("New Year");
    expect(f.days).toBe(5);
  });

  it("never invents a future lunar date once listed dates pass", () => {
    const diwali = DATED_FESTIVALS.find((f) => f.name === "Diwali");
    expect(nextOccurrence(diwali, new Date(2026, 9, 21))).toBeNull();
    // Far from any computable festival and past all dated ones → hidden.
    expect(getUpcomingFestival(new Date(2027, 2, 1))).toBeNull();
  });

  it("shows the New Year banner 27 Dec – 7 Jan, then auto-expires", () => {
    expect(getNewYearBanner(new Date(2026, 11, 25))).toBeNull(); // Christmas
    expect(getNewYearBanner(new Date(2026, 11, 26))).toBeNull();
    expect(getNewYearBanner(new Date(2026, 11, 27))).toEqual({ year: 2027, phase: "eve" });
    expect(getNewYearBanner(new Date(2026, 11, 31, 19, 43))).toEqual({ year: 2027, phase: "eve" });
    expect(getNewYearBanner(new Date(2027, 0, 1))).toEqual({ year: 2027, phase: "new" });
    expect(getNewYearBanner(new Date(2027, 0, 7, 23, 59))).toEqual({ year: 2027, phase: "new" });
    expect(getNewYearBanner(new Date(2027, 0, 8))).toBeNull(); // expired, not stale
    expect(getNewYearBanner(new Date(2027, 5, 15))).toBeNull();
    // Evergreen: same window next year welcomes 2028.
    expect(getNewYearBanner(new Date(2027, 11, 31))).toEqual({ year: 2028, phase: "eve" });
  });

  it("still surfaces a dated festival inside the window", () => {
    const f = getUpcomingFestival(new Date(2026, 9, 10));
    expect(f.name).toBe("Diwali");
    expect(f.days).toBe(10);
  });
});

describe("category slugs", () => {
  it("slugifies names deterministically", () => {
    expect(slugifyCategory("Embroidery Hoops")).toBe("embroidery-hoops");
    expect(slugifyCategory("Hair Accessories & Clips")).toBe("hair-accessories-and-clips");
    expect(slugifyCategory("  Potli  Bags! ")).toBe("potli-bags");
    expect(slugifyCategory("")).toBe("");
    expect(categoryPath("Keychains")).toBe("/category/keychains");
    expect(categoryPath("")).toBe("/products");
  });

  const tree = [
    { name: "Jewellery", isActive: true, subcategories: [{ name: "Necklaces", isActive: true }, { name: "Old Line", isActive: false }] },
    { name: "Embroidery Hoops", isActive: true, subcategories: [] },
    { name: "Retired", isActive: false, subcategories: [] },
  ];

  it("resolves top-level and subcategory slugs", () => {
    expect(resolveCategorySlug("embroidery-hoops", tree)).toEqual({ name: "Embroidery Hoops", parentName: null, isSubcategory: false });
    expect(resolveCategorySlug("necklaces", tree)).toEqual({ name: "Necklaces", parentName: "Jewellery", isSubcategory: true });
  });

  it("rejects unknown, inactive and empty slugs", () => {
    expect(resolveCategorySlug("nope", tree)).toBeNull();
    expect(resolveCategorySlug("retired", tree)).toBeNull();
    expect(resolveCategorySlug("old-line", tree)).toBeNull();
    expect(resolveCategorySlug("", tree)).toBeNull();
    expect(resolveCategorySlug("jewellery", [])).toBeNull();
  });
});

describe("pull-to-refresh maths", () => {
  it("damps and caps the pull", () => {
    expect(dampedOffset(0)).toBe(0);
    expect(dampedOffset(-50)).toBe(0);
    expect(dampedOffset(100)).toBeCloseTo(45);
    expect(dampedOffset(10000)).toBe(PTR_MAX_PULL);
  });

  it("progress and trigger use the same threshold", () => {
    expect(pullProgress(0)).toBe(0);
    expect(pullProgress(PTR_THRESHOLD)).toBe(1);
    expect(shouldTrigger(PTR_THRESHOLD - 1)).toBe(false);
    expect(shouldTrigger(PTR_THRESHOLD)).toBe(true);
  });

  it("only starts at scroll top on a vertical, unclaimed gesture", () => {
    expect(canStartPull({ scrollY: 0, dy: 40, dx: 5 })).toBe(true);
    expect(canStartPull({ scrollY: 120, dy: 40, dx: 5 })).toBe(false);
    expect(canStartPull({ scrollY: 0, dy: 10, dx: 60 })).toBe(false); // horizontal rail
    expect(canStartPull({ scrollY: 0, dy: -40, dx: 0 })).toBe(false);
    expect(canStartPull({ scrollY: 0, dy: 40, dx: 0, disabled: true })).toBe(false);
  });
});

describe("recently viewed hygiene", () => {
  it("drops malformed and duplicate entries, keeps newest first", () => {
    const stored = [
      { _id: "a", name: "A" },
      { _id: "a", name: "A again" },
      { name: "no id" },
      { _id: "b", name: "  " },
      null,
      { _id: "c", name: "C" },
    ];
    expect(sanitiseRecentlyViewed(stored).map((p) => p._id)).toEqual(["a", "c"]);
    expect(sanitiseRecentlyViewed("junk")).toEqual([]);
    expect(sanitiseRecentlyViewed(stored, 1)).toHaveLength(1);
  });

  it("hides gone/inactive products, refreshes live fields otherwise", () => {
    const stored = { _id: "a", name: "Old", price: 100 };
    expect(mergeLiveProduct(stored, null)).toBeNull();
    expect(mergeLiveProduct(stored, { _id: "a", isActive: false })).toBeNull();
    expect(mergeLiveProduct(stored, { _id: "a", name: "New", price: 120 }).price).toBe(120);
  });

  it("prunes storage only on a definitive 404", () => {
    expect(shouldPruneRecentlyViewed({ status: 404 })).toBe(true);
    expect(shouldPruneRecentlyViewed({ status: 500 })).toBe(false);
    expect(shouldPruneRecentlyViewed({ status: "FETCH_ERROR" })).toBe(false);
    expect(shouldPruneRecentlyViewed(null)).toBe(false);
  });
});

import { initialCheckoutStep } from "../checkoutStart";
describe("checkout start step", () => {
  it("skips duplicate review only for mobile cart arrivals without custom items", () => {
    expect(initialCheckoutStep({ fromCart: true, isMobile: true, hasCustomItems: false, itemCount: 2 })).toBe(2);
    expect(initialCheckoutStep({ fromCart: true, isMobile: true, hasCustomItems: true, itemCount: 2 })).toBe(1);
    expect(initialCheckoutStep({ fromCart: true, isMobile: false, hasCustomItems: false, itemCount: 2 })).toBe(1);
    expect(initialCheckoutStep({ fromCart: false, isMobile: true, hasCustomItems: false, itemCount: 2 })).toBe(1);
    expect(initialCheckoutStep({ fromCart: true, isMobile: true, hasCustomItems: false, itemCount: 0 })).toBe(1);
    expect(initialCheckoutStep()).toBe(1);
  });
});
