import { useCallback, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { productsApi } from "../services/productsApi";

/**
 * Route-chunk + data prefetching.
 *
 * The dynamic imports below resolve to the exact modules App.js lazy-loads,
 * so Vite/Rollup emit one shared chunk per page — preloading here means the
 * later React.lazy render resolves instantly instead of suspending (which,
 * under React Router v7 transitions, leaves the old page on screen with no
 * feedback while the chunk downloads).
 */
const CHUNK_LOADERS = {
  productDetail: () => import("../pages/ProductDetail"),
  productListing: () => import("../pages/ProductListing"),
  checkout: () => import("../pages/Checkout"),
  login: () => import("../pages/Login"),
  imageCarouselModal: () => import("../components/ImageCarouselModal"),
};

const startedChunks = new Set();

export function preloadRouteChunk(name) {
  if (startedChunks.has(name) || !CHUNK_LOADERS[name]) return;
  startedChunks.add(name);
  // A failed preload (offline, deploy raced) must not poison the cache:
  // allow a later attempt, and never surface an unhandled rejection.
  CHUNK_LOADERS[name]().catch(() => startedChunks.delete(name));
}

export const preloadImageCarouselModal = () => preloadRouteChunk("imageCarouselModal");

/**
 * Warm everything the PDP needs for one product: its route chunk and the
 * getProduct RTK Query entry (same cache key the PDP reads, so the detail
 * fetch is already in flight / done by the time the page mounts).
 * `force: false` = no refetch if fresh data is already cached.
 */
export function prefetchProduct(dispatch, id) {
  if (!id) return;
  preloadRouteChunk("productDetail");
  dispatch(productsApi.util.prefetch("getProduct", id, { force: false }));
}

/**
 * Intent handlers for a product card: hover (after a short dwell so merely
 * sweeping the mouse across the grid doesn't fire a fetch per card),
 * pointerdown (touch + mouse — fires before click, giving the fetch a head
 * start), and keyboard focus.
 */
const HOVER_INTENT_MS = 90;

export function useProductPrefetch(id) {
  const dispatch = useDispatch();
  const timerRef = useRef(null);

  const cancelHover = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => cancelHover, [cancelHover]);

  const onMouseEnter = useCallback(() => {
    cancelHover();
    timerRef.current = setTimeout(() => prefetchProduct(dispatch, id), HOVER_INTENT_MS);
  }, [dispatch, id, cancelHover]);

  const prefetchNow = useCallback(() => {
    cancelHover();
    prefetchProduct(dispatch, id);
  }, [dispatch, id, cancelHover]);

  return {
    onMouseEnter,
    onMouseLeave: cancelHover,
    onPointerDown: prefetchNow,
    onFocus: prefetchNow,
  };
}

/**
 * Idle-time preloading of the main shop routes after first load, so the
 * common journeys (home → listing → PDP → checkout/login) rarely wait on a
 * chunk download. Respects Data Saver; on slow connections only the two
 * browsing routes are warmed. Returns a cancel function.
 */
export function scheduleIdlePrefetch() {
  if (typeof window === "undefined") return () => {};
  const connection = navigator.connection;
  if (connection?.saveData) return () => {};
  const slow = /(^|-)2g$/.test(connection?.effectiveType || "");

  let cancelled = false;
  const timers = [];
  const idle = (fn, timeout) => {
    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(
        () => { if (!cancelled) fn(); },
        { timeout },
      );
      timers.push(() => window.cancelIdleCallback?.(handle));
    } else {
      const t = setTimeout(() => { if (!cancelled) fn(); }, Math.min(timeout, 2000));
      timers.push(() => clearTimeout(t));
    }
  };

  // First wave only after interaction or 12 s: preloading listing/PDP/
  // checkout/login during initial load inflated Lighthouse TBT/unused JS
  // on the home page, where none of those chunks are needed yet.
  const start = () => idle(() => {
    preloadRouteChunk("productListing");
    preloadRouteChunk("productDetail");
    if (!slow) {
      // Second wave, later: checkout/login are less certain destinations.
      const t = setTimeout(() => {
        if (cancelled) return;
        idle(() => {
          preloadRouteChunk("checkout");
          preloadRouteChunk("login");
        }, 4000);
      }, 3000);
      timers.push(() => clearTimeout(t));
    }
  }, 4000);
  const events = ["pointerdown", "keydown", "touchstart"];
  const onInteract = () => { events.forEach((e) => window.removeEventListener(e, onInteract)); clearTimeout(fallback); start(); };
  events.forEach((e) => window.addEventListener(e, onInteract, { once: true, passive: true }));
  const fallback = setTimeout(onInteract, 12000);
  timers.push(() => { clearTimeout(fallback); events.forEach((e) => window.removeEventListener(e, onInteract)); });

  return () => {
    cancelled = true;
    timers.forEach((cancel) => cancel());
  };
}
