/**
 * Real store stats from GET /api/stats/public — the ONLY source for the
 * counts/ratings/testimonials shown on the home page. Anything missing,
 * zero or malformed normalises to null/[] so the UI hides that claim
 * entirely instead of showing an invented number.
 */

const positiveInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
};

const validRating = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n <= 5 ? Math.round(n * 10) / 10 : null;
};

/** Accepts the raw API body ({success,data}) or the data object itself. */
export function normalizePublicStats(raw) {
  const d = raw?.data && typeof raw.data === "object" ? raw.data : raw;
  if (!d || typeof d !== "object") {
    return { productCount: null, averageRating: null, reviewCount: null, testimonials: [] };
  }
  const testimonials = (Array.isArray(d.testimonials) ? d.testimonials : [])
    .filter((t) => t && typeof t.text === "string" && t.text.trim() && typeof t.name === "string" && t.name.trim())
    .map((t) => ({
      name: t.name.trim(),
      rating: validRating(t.rating) ?? 5,
      text: t.text.trim(),
      productName: typeof t.productName === "string" ? t.productName.trim() : "",
      createdAt: t.createdAt || null,
    }));
  return {
    productCount: positiveInt(d.productCount),
    averageRating: validRating(d.averageRating),
    reviewCount: positiveInt(d.reviewCount),
    testimonials,
  };
}

const inrCount = (n) => n.toLocaleString("en-IN");

/**
 * Hero/story stat tiles, in display order. Only stats the API actually
 * reported are included — an empty array means "render no stat row".
 * `value`/`decimals` feed the count-up animation; `display` is the final text.
 */
export function buildTrustStats(stats) {
  const s = normalizePublicStats(stats);
  const out = [];
  if (s.productCount) {
    out.push({ key: "products", value: s.productCount, decimals: 0, suffix: "", display: inrCount(s.productCount), label: "Handmade products", icon: "🎨" });
  }
  if (s.reviewCount) {
    out.push({ key: "reviews", value: s.reviewCount, decimals: 0, suffix: "", display: inrCount(s.reviewCount), label: s.reviewCount === 1 ? "Customer review" : "Customer reviews", icon: "💬" });
  }
  if (s.averageRating) {
    out.push({ key: "rating", value: s.averageRating, decimals: 1, suffix: "/5", display: `${s.averageRating.toFixed(1)}/5`, label: "Avg. rating", icon: "⭐" });
  }
  return out;
}

/** Floating hero chip text, or null when there's no real rating to show. */
export function ratingChipText(stats) {
  const s = normalizePublicStats(stats);
  if (!s.averageRating) return null;
  if (!s.reviewCount) return `${s.averageRating.toFixed(1)}/5 average rating`;
  return `${s.averageRating.toFixed(1)}/5 · ${inrCount(s.reviewCount)} ${s.reviewCount === 1 ? "review" : "reviews"}`;
}

/** Marquee rating item, or null when there's no real rating to show. */
export function marqueeRatingText(stats) {
  const s = normalizePublicStats(stats);
  return s.averageRating ? `⭐ ${s.averageRating.toFixed(1)}/5 Average Rating` : null;
}

/** "How it works" first-step copy, with the real catalogue size when known. */
export function browseStepText(stats) {
  const s = normalizePublicStats(stats);
  const count = s.productCount ? `${inrCount(s.productCount)} ` : "";
  return `Explore ${count}unique handcrafted products across every category — from resin art to custom jewelry.`;
}
