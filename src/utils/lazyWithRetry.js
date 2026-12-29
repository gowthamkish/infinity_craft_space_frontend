import { lazy } from "react";

// After a new deploy, an already-open tab (or a service-worker-cached shell,
// or an updated Android app whose WebView cache kept the old shell) can
// reference hashed chunk filenames that no longer exist. The dynamic import
// then rejects and the route ErrorBoundary shows "Oops! Something went
// wrong" even though the new build is fine. Recover by purging caches and
// reloading to fetch the fresh index/chunks.
//
// Reload guard is count-based, not a single 60s lockout: several deploys can
// land within a minute (as happened 2026-12-29), and a lockout then strands
// the user on the error screen. Allow up to MAX_RELOADS within the window;
// beyond that the chunk is genuinely broken and the boundary should show.
const RELOAD_KEY = "ics_chunk_reloads";
const RELOAD_WINDOW_MS = 5 * 60_000;
const MAX_RELOADS = 3;

export const isChunkLoadError = (error) => {
  const message = `${error?.name || ""} ${error?.message || error || ""}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script|not a valid JavaScript MIME type|Expected a JavaScript module script|Unable to preload CSS|Failed to fetch.*\/assets\/|net::ERR_(FAILED|ABORTED).*\.js/i.test(
    message,
  );
};

/** Pure guard: given past reload timestamps, may we reload again at `now`? */
export const shouldReloadForChunkError = (pastReloads, now = Date.now()) => {
  const list = Array.isArray(pastReloads)
    ? pastReloads
    : pastReloads
      ? [Number(pastReloads)]
      : [];
  const recent = list.filter(
    (t) => Number.isFinite(t) && now - t < RELOAD_WINDOW_MS,
  );
  return recent.length < MAX_RELOADS;
};

const readReloads = () => {
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/** Drop service-worker caches so the reload cannot reuse a poisoned shell. */
export const purgeAppCaches = async () => {
  try {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
  } catch { /* ignore */ }
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    await reg?.update?.();
  } catch { /* ignore */ }
};

export const reloadOnceForChunkError = () => {
  const now = Date.now();
  const past = readReloads();
  if (!shouldReloadForChunkError(past, now)) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify([...past, now]));
  } catch {
    // sessionStorage unavailable (private mode): still reload.
  }
  // Purge first (bounded wait), then reload fresh. In the Android app there
  // is no service worker; cache purge is a no-op and reload re-reads the
  // bundled assets, clearing any stale WebView shell.
  Promise.race([
    purgeAppCaches(),
    new Promise((r) => setTimeout(r, 800)),
  ]).finally(() => window.location.reload());
  return true;
};

export const lazyWithRetry = (factory) =>
  lazy(async () => {
    try {
      return await factory();
    } catch (error) {
      if (isChunkLoadError(error) && reloadOnceForChunkError()) {
        // Keep Suspense pending while the page reloads.
        return new Promise(() => {});
      }
      throw error;
    }
  });

export default lazyWithRetry;
