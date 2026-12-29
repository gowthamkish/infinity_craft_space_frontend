import { lazy } from "react";

// After a new deploy, an already-open tab (or a service-worker-cached shell)
// can reference hashed chunk filenames that no longer exist. The dynamic
// import then rejects ("Failed to fetch dynamically imported module") and
// the route ErrorBoundary shows "Oops! Something went wrong" even though
// the new build is fine. Recover by reloading once to fetch the fresh
// index/chunks; a sessionStorage timestamp prevents reload loops if the
// chunk is genuinely broken.
const RELOAD_KEY = "ics_chunk_reload_at";
const RELOAD_WINDOW_MS = 60_000;

export const isChunkLoadError = (error) => {
  const message = `${error?.name || ""} ${error?.message || error || ""}`;
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script|not a valid JavaScript MIME type|Expected a JavaScript module script/i.test(
    message,
  );
};

export const shouldReloadForChunkError = (lastReloadAt, now = Date.now()) =>
  !lastReloadAt || now - Number(lastReloadAt) > RELOAD_WINDOW_MS;

export const reloadOnceForChunkError = () => {
  try {
    const last = sessionStorage.getItem(RELOAD_KEY);
    if (!shouldReloadForChunkError(last)) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage unavailable (private mode): still reload once per error.
  }
  window.location.reload();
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
