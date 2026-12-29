// RTK Query cache shapes are not uniform:
// - infinite queries store { pages: [page, ...], pageParams: [...] }
// - normal paginated endpoints in this app store { products: [...], page, pages: <count>, total }
// Treating every truthy `pages` value as an array crashes PDP preview when a
// home/listing getProducts response (pages = number) is already cached.
// Always go through these guards before mapping cached query data.

export const asArray = (value) => (Array.isArray(value) ? value : []);

export const infinitePages = (data) => asArray(data?.pages);

export const flattenInfinitePages = (data, key) =>
  infinitePages(data).flatMap((page) => asArray(page?.[key]));

// Find a product already present in any cached query for PDP instant preview.
// Handles infinite-feed pages, normal { products, pages: count } responses,
// bare product arrays, and ignores every other cached shape safely.
export const findCachedProduct = (queries, id) => {
  if (!id || !queries || typeof queries !== "object") return null;

  for (const query of Object.values(queries)) {
    const data = query?.data;
    if (!data) continue;

    const lists = Array.isArray(data?.pages)
      ? data.pages.map((page) => asArray(page?.products))
      : Array.isArray(data?.products)
        ? [data.products]
        : Array.isArray(data)
          ? [data]
          : [];

    for (const list of lists) {
      const hit = list.find((p) => p && (p._id === id || p.slug === id));
      if (hit) return hit;
    }
  }

  return null;
};
