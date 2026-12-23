/**
 * Map listing UI filters to backend GET /api/products query params.
 * Backend sort is a Mongoose sort string; only allow-listed values are sent.
 */
export const SORT_TO_BACKEND = {
  "price-low-high": "price",
  "price-high-low": "-price",
  "name-asc": "name",
  "name-desc": "-name",
};

export function buildProductFeedParams({ filters = {}, categories = [], limit } = {}) {
  const params = {};
  if (limit) params.limit = limit;

  const search = filters.searchTerm?.trim();
  if (search) params.search = search;

  // UI selection is a single category name or a single subcategory name.
  // Classify it against the category tree so a subcategory deep link
  // (?category=<sub name>) still sends category + subCategory correctly.
  const selected = filters.categories?.[0];
  if (selected) {
    const parent = categories.find((c) => c.name === selected);
    const owner = parent
      ? null
      : categories.find((c) => c.subcategories?.some((s) => s.name === selected));
    if (parent) {
      params.category = parent.name;
    } else if (owner) {
      params.category = owner.name;
      params.subCategory = selected;
    } else {
      // Category tree not loaded yet (or unknown name): send as category;
      // params recompute once categories arrive.
      params.category = selected;
    }
  }

  const price = filters.priceRange;
  if (price) {
    if (Number.isFinite(price.min) && price.min > 0) params.minPrice = price.min;
    if (Number.isFinite(price.max)) params.maxPrice = price.max;
  }

  const sort = SORT_TO_BACKEND[filters.sortBy];
  if (sort) params.sort = sort;

  if (filters.customizable) params.customizable = "true";

  return params;
}
