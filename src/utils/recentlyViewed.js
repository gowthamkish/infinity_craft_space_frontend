// Recently-viewed storage hygiene (pure, unit-tested).
// localStorage entries are full product snapshots from whenever the PDP was
// opened — they can be stale, duplicated, or point at products that no
// longer exist. The rail re-validates each entry against the live product
// API; these helpers decide what is worth validating/rendering.

export const RECENTLY_VIEWED_KEY = "recentlyViewedProducts";
export const RECENTLY_VIEWED_MAX = 10;

/** Keep well-formed, de-duplicated entries (newest first), capped. */
export function sanitiseRecentlyViewed(stored, limit = RECENTLY_VIEWED_MAX) {
  if (!Array.isArray(stored)) return [];
  const seen = new Set();
  const out = [];
  for (const item of stored) {
    const id = item?._id;
    if (!id || typeof id !== "string" || seen.has(id)) continue;
    if (typeof item.name !== "string" || !item.name.trim()) continue;
    seen.add(id);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Merge a freshly fetched product over its stored snapshot. Returns null
 * when the live product is gone/inactive so the rail hides (and prunes)
 * it instead of linking to a dead PDP.
 */
export function mergeLiveProduct(stored, live) {
  if (!live || live.isActive === false || !live._id) return null;
  return { ...stored, ...live };
}

/** Only a definitive 404 prunes storage — offline/5xx must not erase history. */
export function shouldPruneRecentlyViewed(error) {
  return error?.status === 404;
}
