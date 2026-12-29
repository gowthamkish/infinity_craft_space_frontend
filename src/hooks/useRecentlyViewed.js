import { useState, useEffect, useCallback } from "react";
import { sanitiseRecentlyViewed, RECENTLY_VIEWED_KEY, RECENTLY_VIEWED_MAX } from "../utils/recentlyViewed";

// Hook for managing recently viewed products in localStorage
export const useRecentlyViewed = () => {
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  const STORAGE_KEY = RECENTLY_VIEWED_KEY;
  const MAX_ITEMS = RECENTLY_VIEWED_MAX;

  useEffect(() => {
    // Load from localStorage on mount (sanitised: malformed/duplicate
    // snapshots from older versions are dropped, never rendered)
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setRecentlyViewed(sanitiseRecentlyViewed(JSON.parse(stored)));
    } catch {
      /* corrupt storage — start empty rather than crash the page */
    }
  }, [STORAGE_KEY]);

  const addProduct = useCallback((product) => {
    setRecentlyViewed((prev) => {
      // Remove if already in list
      const filtered = prev.filter((item) => item._id !== product._id);

      // Add to front — slim snapshot only: full product objects bloat
      // localStorage and a quota throw inside this updater would crash
      // the PDP render. Storage failure must never break the page.
      const slim = {
        _id: product._id, slug: product.slug, name: product.name,
        price: product.price, compareAtPrice: product.compareAtPrice,
        category: product.category,
        images: (product.images || []).slice(0, 1),
      };
      const updated = [slim, ...filtered].slice(0, MAX_ITEMS);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch { /* quota/unavailable — history is best-effort */ }

      return updated;
    });
  }, [MAX_ITEMS, STORAGE_KEY]);

  const clearAll = useCallback(() => {
    setRecentlyViewed([]);
    localStorage.removeItem(STORAGE_KEY);
  }, [STORAGE_KEY]);

  const removeProduct = useCallback((productId) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((item) => item._id !== productId);
      try {
        if (filtered.length === 0) localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
      } catch { /* best-effort */ }
      return filtered;
    });
  }, [STORAGE_KEY]);

  return {
    recentlyViewed,
    addProduct,
    removeProduct,
    clearAll,
  };
};

// Hook for managing wishlist (favorites)
export const useWishlist = (userId) => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  const STORAGE_KEY = `wishlist_${userId}`;

  useEffect(() => {
    if (!userId) return;

    // Load from localStorage
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setWishlist(JSON.parse(stored));
      } catch (error) {
        console.error("Error loading wishlist:", error);
      }
    }
  }, [userId, STORAGE_KEY]);

  const toggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item._id === product._id);
      const updated = exists
        ? prev.filter((item) => item._id !== product._id)
        : [...prev, product];

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const isInWishlist = (productId) => {
    return wishlist.some((item) => item._id === productId);
  };

  return {
    wishlist,
    toggleWishlist,
    isInWishlist,
    loading,
  };
};
