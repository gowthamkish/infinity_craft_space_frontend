import { describe, it, expect } from "vitest";
import {
  normalizePublicStats,
  buildTrustStats,
  ratingChipText,
  marqueeRatingText,
  browseStepText,
} from "../publicStats";

describe("normalizePublicStats", () => {
  it("unwraps the API envelope and keeps real values", () => {
    const s = normalizePublicStats({
      success: true,
      data: {
        productCount: 87,
        averageRating: 4.666,
        reviewCount: 23,
        testimonials: [{ name: "Asha", rating: 5, text: "Lovely", productName: "Resin Tray" }],
      },
    });
    expect(s).toEqual({
      productCount: 87,
      averageRating: 4.7,
      reviewCount: 23,
      testimonials: [{ name: "Asha", rating: 5, text: "Lovely", productName: "Resin Tray", createdAt: null }],
    });
  });

  it("turns missing/zero/null stats into nulls so the UI hides them", () => {
    for (const raw of [undefined, null, {}, { data: null }, { productCount: 0, averageRating: null, reviewCount: 0, testimonials: [] }]) {
      expect(normalizePublicStats(raw)).toEqual({
        productCount: null,
        averageRating: null,
        reviewCount: null,
        testimonials: [],
      });
    }
  });

  it("rejects impossible ratings and junk testimonials", () => {
    const s = normalizePublicStats({
      averageRating: 9,
      testimonials: [{ name: "", text: "x" }, { name: "A", text: "  " }, null, { name: "B", rating: 4, text: "Good" }],
    });
    expect(s.averageRating).toBeNull();
    expect(s.testimonials.map((t) => t.name)).toEqual(["B"]);
  });
});

describe("trust display helpers", () => {
  it("shows no stat tiles at all when the API reports nothing", () => {
    expect(buildTrustStats(undefined)).toEqual([]);
    expect(buildTrustStats({ productCount: 0, averageRating: null, reviewCount: 0 })).toEqual([]);
    expect(ratingChipText(null)).toBeNull();
    expect(marqueeRatingText({ averageRating: null })).toBeNull();
  });

  it("formats real counts as-is and rating to one decimal", () => {
    const stats = { productCount: 87, averageRating: 4.66, reviewCount: 1234 };
    expect(buildTrustStats(stats).map((s) => s.display)).toEqual(["87", "1,234", "4.7/5"]);
    expect(ratingChipText(stats)).toBe("4.7/5 · 1,234 reviews");
    expect(marqueeRatingText(stats)).toBe("⭐ 4.7/5 Average Rating");
    expect(browseStepText(stats)).toContain("Explore 87 unique");
  });

  it("hides only the missing pieces", () => {
    expect(buildTrustStats({ productCount: 12 }).map((s) => s.key)).toEqual(["products"]);
    expect(ratingChipText({ averageRating: 5, reviewCount: 0 })).toBe("5.0/5 average rating");
    expect(ratingChipText({ averageRating: 4.5, reviewCount: 1 })).toBe("4.5/5 · 1 review");
    expect(browseStepText(null)).toBe(
      "Explore unique handcrafted products across every category — from resin art to custom jewelry.",
    );
  });
});
