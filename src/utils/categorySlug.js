// Category landing routes: /category/:slug
//
// Categories have no slug column in the database — the slug is derived
// deterministically from the category name, identically on the frontend
// (routing/canonical) and the backend (sitemap). Keep this algorithm in
// sync with backend utils/categorySlug.js.

export function slugifyCategory(name) {
  return String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents left by NFKD
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function categoryPath(name) {
  const slug = slugifyCategory(name);
  return slug ? `/category/${slug}` : "/products";
}

/**
 * Resolve a /category/:slug against the public category tree.
 * Matches a top-level category first, then a subcategory.
 * Returns { name, parentName, isSubcategory } or null when unknown
 * (caller renders the listing unfiltered + noindex, never a fake page).
 */
export function resolveCategorySlug(slug, categories = []) {
  const wanted = slugifyCategory(slug);
  if (!wanted) return null;
  const active = (categories || []).filter((c) => c && typeof c === "object" && c.isActive !== false);
  for (const cat of active) {
    if (slugifyCategory(cat.name) === wanted) {
      return { name: cat.name, parentName: null, isSubcategory: false };
    }
  }
  for (const cat of active) {
    for (const sub of cat.subcategories || []) {
      const subName = typeof sub === "string" ? sub : sub?.name;
      const subActive = typeof sub === "string" || sub?.isActive !== false;
      if (subName && subActive && slugifyCategory(subName) === wanted) {
        return { name: subName, parentName: cat.name, isSubcategory: true };
      }
    }
  }
  return null;
}
