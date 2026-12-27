import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import { useGetPublicCategoriesQuery } from "../services/categoriesApi";
import { useGetProductsQuery } from "../services/productsApi";
import { buildCloudinaryUrl } from "../components/OptimizedImage";
import { PLACEHOLDER_SRC, onImgError } from "../utils/imageFallback";
import { categoryPath } from "../utils/categorySlug";
import PullToRefreshIndicator from "../components/PullToRefreshIndicator";
import { usePullToRefresh } from "../hooks/usePullToRefresh";

// Mobile-first categories screen. Data is real only: category names from
// the public categories API, imagery/counts from the live catalogue.
// Falls back to catalogue-derived categories if the API list is empty.
export default function Categories() {
  const { data: apiCategories = [], isLoading: catsLoading, isError: catsError, refetch: refetchCategories } =
    useGetPublicCategoriesQuery();
  const { data: productsPage, isLoading: productsLoading, refetch: refetchProducts } = useGetProductsQuery(undefined);
  const ptr = usePullToRefresh(async () => {
    await Promise.allSettled([refetchCategories(), refetchProducts()]);
  });
  const products = productsPage?.products ?? [];

  const categories = useMemo(() => {
    const byName = new Map();
    for (const p of products) {
      if (!p.category) continue;
      const entry = byName.get(p.category);
      if (entry) entry.count += 1;
      else byName.set(p.category, {
        name: p.category,
        img: p.images?.[0]?.url || p.image?.url || p.image,
        count: 1,
        subcategories: [],
      });
    }
    const fromApi = (apiCategories || []).filter((c) => typeof c === "string" || c.isActive !== false)
      .map((c) => {
        const name = typeof c === "string" ? c : c.name;
        if (!name) return null;
        const derived = byName.get(name);
        return {
          name,
          img: (typeof c === "object" && (c.image?.url || c.image)) || derived?.img,
          count: derived?.count,
          subcategories: ((typeof c === "object" && c.subcategories) || []).filter((sub) => typeof sub === "string" || sub.isActive !== false),
        };
      })
      .filter(Boolean);
    return fromApi.length ? fromApi : [...byName.values()];
  }, [apiCategories, products]);

  const loading = catsLoading || productsLoading;

  return (
    <>
      <SEOHead
        title="Shop by Category | Infinity Craft Space"
        description="Browse handmade and customisable gifts by category at Infinity Craft Space."
        url={`${SEO_CONFIG.SITE_URL}/categories`}
      />
      <Header />
      <PullToRefreshIndicator offset={ptr.offset} refreshing={ptr.refreshing} progress={ptr.progress} />
      <main id="main-content" tabIndex={-1} className="m-screen">
        <h1 className="m-screen__title">Categories</h1>
        {loading ? (
          <div className="m-cat-grid" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="m-skel-card" />)}
          </div>
        ) : catsError && categories.length === 0 ? (
          <div className="m-empty">
            <p>Categories could not be loaded. Please check your connection and try again.</p>
            <Link className="m-btn-primary" to="/products">Browse all products</Link>
          </div>
        ) : categories.length === 0 ? (
          <div className="m-empty">
            <p>No categories yet.</p>
            <Link className="m-btn-primary" to="/products">Browse all products</Link>
          </div>
        ) : (
          <div className="m-cat-grid">
            {categories.map((cat) => (
              <div key={cat.name} className="m-cat-card">
                <Link
                  to={categoryPath(cat.name)}
                  className="m-cat-card__main"
                  aria-label={`Shop ${cat.name}`}
                >
                  <img
                    src={buildCloudinaryUrl(cat.img, 520) || PLACEHOLDER_SRC}
                    alt=""
                    width="400"
                    height="300"
                    loading="lazy"
                    decoding="async"
                    onError={onImgError}
                  />
                  <span className="m-cat-card__name">{cat.name}</span>
                  {cat.count != null && (
                    <span className="m-cat-card__count">
                      {cat.count} {cat.count === 1 ? "product" : "products"}
                    </span>
                  )}
                </Link>
                {cat.subcategories?.length > 0 && (
                  <div className="m-cat-card__subs">
                    {cat.subcategories.map((sub) => {
                      const subName = typeof sub === "string" ? sub : sub.name;
                      if (!subName) return null;
                      return (
                        <Link
                          key={subName}
                          className="m-chip"
                          to={categoryPath(subName)}
                        >
                          {subName}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
