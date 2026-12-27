/**
 * Guard for hand-typed product links in admin content (blog/banner copy).
 * A link like /product/crochet-bouquet only works if a product with that
 * exact slug (or id) exists — otherwise shoppers land on "Product not
 * found". External and category links are left alone.
 */

// Matches /product/<slug> anywhere: markdown links, plain text, full URLs.
// Stops at whitespace, quotes, brackets and URL punctuation.
/**
 * Canonical in-app path for a product: slug-based when the product has a
 * slug (SEO-friendly, matches the PDP canonical), id as fallback for
 * slug-less/legacy records (e.g. old recently-viewed entries).
 */
export function productPath(product) {
  return `/product/${product?.slug || product?._id}`;
}

const PRODUCT_LINK_RE = /\/product\/([A-Za-z0-9][A-Za-z0-9_-]*)/g;

/** Unique product slugs/ids referenced by /product/<slug> links in `text`. */
export function extractProductLinkSlugs(text) {
  if (typeof text !== "string" || !text) return [];
  const slugs = [];
  for (const match of text.matchAll(PRODUCT_LINK_RE)) {
    if (!slugs.includes(match[1])) slugs.push(match[1]);
  }
  return slugs;
}

/**
 * Check every /product/<slug> link in `text` with `lookup(slug)`, which
 * resolves truthy when the product exists and rejects/returns falsy when
 * it doesn't. Returns the slugs that could NOT be verified. A lookup that
 * fails for a non-404 reason (offline, 5xx) also counts as unverified —
 * callers warn rather than block, so a flaky network never stops a save.
 */
export async function findDeadProductLinks(text, lookup) {
  const slugs = extractProductLinkSlugs(text);
  const dead = [];
  for (const slug of slugs) {
    try {
      if (!(await lookup(slug))) dead.push(slug);
    } catch {
      dead.push(slug);
    }
  }
  return dead;
}

/** Admin-facing warning for dead product links, or "" when all are fine. */
export function deadProductLinkWarning(deadSlugs) {
  if (!deadSlugs?.length) return "";
  const links = deadSlugs.map((s) => `/product/${s}`).join(", ");
  return `Heads up: ${links} ${deadSlugs.length === 1 ? "doesn't" : "don't"} match any product, so shoppers would see "Product not found". Open the product in Admin → Products, copy its exact web address (slug) from the storefront, and use that — or link to /products instead. You can still save.`;
}
