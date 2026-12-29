import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { Provider } from "react-redux";
import { store } from "./app/store";
import { ToastProvider } from "./context/ToastContext";
import { fetchCurrentUser } from "./features/authSlice";
import { fetchUserCart } from "./features/cartSlice";
import { reloadOnceForChunkError } from "./utils/lazyWithRetry";

// Vite fires this when a preloaded chunk 404s after a new deploy.
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  reloadOnceForChunkError();
});

// Restore session: the access token is memory-only, so on reload this
// profile call goes out with just the httpOnly cookies; if the access
// cookie has expired the axios interceptor exchanges the refresh cookie
// (or, in the app, the native-stored refresh token) for a fresh access
// token and retries — no token is ever read from web storage.
// On mobile (iOS Safari ITP), cookies may not be immediately available after login.
// Retry once after a short delay if the first attempt fails.
store.dispatch(fetchCurrentUser()).then((result) => {
  if (result.payload?._id) {
    store.dispatch(fetchUserCart());
  } else {
    // Retry after 3 s to handle mobile cookie propagation delay
    const loginTime = Number(sessionStorage.getItem("authLoginTime") || 0);
    const recentlyLoggedIn = loginTime && Date.now() - loginTime < 60_000;
    if (recentlyLoggedIn) {
      setTimeout(() => {
        store.dispatch(fetchCurrentUser()).then((r) => {
          if (r.payload?._id) store.dispatch(fetchUserCart());
        });
      }, 3000);
    }
  }
});

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <Provider store={store}>
    <ToastProvider>
      <App />
    </ToastProvider>
  </Provider>,
);

// Register service worker only in production builds to avoid caching during development
// Chrome fires beforeinstallprompt once, possibly before the lazy-loaded
// PWAInstallPrompt mounts — stash it so the banner can still use it.
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  window.__pwaInstallEvent = e;
});

// (Required for the app to be installable as a PWA on Android/iOS.)
const IS_NATIVE_APP = (() => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
if (import.meta.env.PROD && !IS_NATIVE_APP && "serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        updateViaCache: "none",
      });
      console.log(
        "Service Worker registered successfully:",
        registration.scope,
      );

      // Listen for updates
      registration.addEventListener("updatefound", () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener("statechange", () => {
            if (
              newWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              // New content is available, notify user
              console.log("New content is available; please refresh.");
              // You can show a toast notification here
            }
          });
        }
      });
    } catch (error) {
      console.error("Service Worker registration failed:", error);
    }
  });
} else if (import.meta.env.DEV && "serviceWorker" in navigator) {
  // In development, unregister any existing service workers to prevent caching
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      registration.unregister().then(() => {
        console.log("Service Worker unregistered for development");
      });
    });
  });

  // Clear caches in development
  if ("caches" in window) {
    caches.keys().then((cacheNames) => {
      cacheNames.forEach((cacheName) => {
        caches.delete(cacheName).then(() => {
          console.log(`Cache '${cacheName}' cleared for development`);
        });
      });
    });
  }
}

// Performance observer for additional metrics
if (import.meta.env.DEV && "PerformanceObserver" in window) {
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.entryType === "navigation") {
        console.log("[Navigation Timing]", {
          "DNS Lookup": entry.domainLookupEnd - entry.domainLookupStart,
          "TCP Connection": entry.connectEnd - entry.connectStart,
          "Request Time": entry.responseStart - entry.requestStart,
          "Response Time": entry.responseEnd - entry.responseStart,
          "DOM Processing":
            entry.domContentLoadedEventStart - entry.responseEnd,
          "Load Complete": entry.loadEventEnd - entry.navigationStart,
        });
      }

      if (entry.entryType === "resource" && entry.duration > 100) {
        console.warn(`[Slow Resource] ${entry.name} took ${entry.duration}ms`);
      }
    }
  });

  observer.observe({ entryTypes: ["navigation", "resource"] });
}
