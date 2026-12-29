import axios from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "./tokenStore";

// API origin. In production this MUST be set (Vercel env) to the backend
// origin; when unset we fall back to same-origin relative URLs (which the
// Vite dev proxy forwards to localhost:5000) instead of producing
// "undefined/api/..." URLs, and warn loudly so misconfiguration is visible.
const IS_NATIVE_APP = (() => { try { return !!window.Capacitor?.isNativePlatform?.(); } catch { return false; } })();
// In the native app there is no same-origin backend; default to production
// API if the build did not bake VITE_API_URL in. Web behaviour unchanged.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || (IS_NATIVE_APP ? "https://infinity-craft-space-backend.onrender.com" : "")).replace(/\/+$/, "");
if (!API_BASE_URL && import.meta.env.PROD) {
  console.error(
    "[config] VITE_API_URL is not set — API calls will go to this site's origin and likely fail. Set VITE_API_URL to the backend origin and redeploy.",
  );
}

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  headers: {
    "Content-Type": "application/json",
    ...(IS_NATIVE_APP ? { "X-Client-Platform": "capacitor" } : {}),
  },
  withCredentials: true, // Send httpOnly cookies automatically
  timeout: 120000, // 2 minutes timeout for large file uploads
  maxContentLength: Infinity, // Remove content length limit
  maxBodyLength: Infinity, // Remove body length limit
});

// Flag to prevent multiple refresh attempts
let isRefreshing = false;
let failedQueue = [];

// ── CSRF token management ──────────────────────────────────────────────────────
let csrfToken = null;

async function ensureCsrfToken() {
  if (csrfToken) return csrfToken;
  // Restore from sessionStorage across iOS soft-reloads (in-memory state lost)
  try {
    const cached = sessionStorage.getItem("_csrf_token");
    if (cached) {
      csrfToken = cached;
      return csrfToken;
    }
  } catch {
    /* sessionStorage unavailable — proceed */
  }
  try {
    const res = await axios.get(
      `${API_BASE_URL}/api/auth/csrf-token`,
      { withCredentials: true },
    );
    csrfToken = res.data.csrfToken;
    try {
      sessionStorage.setItem("_csrf_token", csrfToken);
    } catch {
      /* ignore */
    }
  } catch {
    // Non-fatal: if CSRF fetch fails, proceed without it (will 403 on state-changing calls)
  }
  return csrfToken;
}

// Native app: refresh cookie is unreliable in WebView, so the backend
// returns the refresh token in the body for Capacitor clients only.
// Persist it in native Preferences. NOTE: Preferences is plain
// SharedPreferences/UserDefaults, NOT Keychain/Keystore-encrypted.
// Mitigations in place: cleared on logout (below), android:allowBackup
// is false so it is excluded from device backups, and the backend
// rotates + revokes refresh tokens. Moving to a secure-storage plugin
// is deferred: adding a new native plugin without a device test risks
// a crash-on-launch (see the push-notifications removal in native.js);
// do it in a change that can be tested on a real device.
async function nativeStoreRefreshToken(token) {
  if (!IS_NATIVE_APP || !token) return;
  try {
    const { Preferences } = await import("@capacitor/preferences");
    await Preferences.set({ key: "_refresh_token", value: token });
  } catch { /* ignore */ }
}
export async function nativeClearRefreshToken() {
  if (!IS_NATIVE_APP) return;
  try {
    const { Preferences } = await import("@capacitor/preferences");
    await Preferences.remove({ key: "_refresh_token" });
  } catch { /* ignore */ }
}

/** Clear every locally held credential: in-memory access token + native refresh token. */
export function clearSessionTokens() {
  clearAccessToken();
  // Fire-and-forget: logout UI must never block on native storage.
  nativeClearRefreshToken();
}

async function nativeReadRefreshToken() {
  if (!IS_NATIVE_APP) return null;
  try {
    const { Preferences } = await import("@capacitor/preferences");
    const { value } = await Preferences.get({ key: "_refresh_token" });
    return value || null;
  } catch { return null; }
}

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor — cookies are sent automatically via withCredentials
api.interceptors.request.use(
  async (config) => {
    // iOS Safari ITP fallback: send the in-memory access token as Bearer
    // (cross-origin httpOnly cookies are blocked by ITP, so Bearer is more
    // reliable). Memory-only — never read from web storage (audit item 4).
    const storedToken = getAccessToken();
    if (storedToken && !config.headers["Authorization"]) {
      config.headers["Authorization"] = `Bearer ${storedToken}`;
    }

    // Attach CSRF token to all state-changing requests
    if (!["get", "head", "options"].includes(config.method?.toLowerCase())) {
      const token = await ensureCsrfToken();
      if (token) config.headers["X-CSRF-Token"] = token;
    }
    // Log large requests in development
    if (import.meta.env.DEV && config.data) {
      const dataSize = JSON.stringify(config.data).length;
      if (dataSize > 1024 * 1024) {
        // > 1MB
        console.log(
          `[Large Request] ${config.url} - ${(dataSize / 1024 / 1024).toFixed(2)}MB`,
        );
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => {
    // Keep any access token the backend returns in memory only.
    if (response.data?.accessToken) setAccessToken(response.data.accessToken);
    if (IS_NATIVE_APP && response.data?.refreshToken) {
      nativeStoreRefreshToken(response.data.refreshToken);
    }
    if ((response.config?.url || "").includes("/api/auth/logout")) {
      clearSessionTokens();
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || "";

    // Paths where we should never attempt a token refresh or redirect
    const noRefreshPaths = [
      "/api/auth/login",
      "/api/auth/register",
      "/api/auth/refresh-token",
    ];
    const isNoRefresh = noRefreshPaths.some((p) => url.includes(p));

    // Handle all 401s on protected endpoints by attempting a token refresh first.
    // On mobile (iOS Safari ITP), cookies may not be sent even right after login,
    // so we must try to refresh before giving up — not just when code === TOKEN_EXPIRED.
    // On 403 "Invalid CSRF token", refresh the CSRF token and retry once.
    // This handles iOS Safari ITP resetting cookies between sessions.
    if (
      error.response?.status === 403 &&
      error.response?.data?.error === "Invalid CSRF token" &&
      !originalRequest._csrfRetry
    ) {
      originalRequest._csrfRetry = true;
      csrfToken = null; // force re-fetch
      try {
        sessionStorage.removeItem("_csrf_token");
      } catch {
        /* ignore */
      }
      const token = await ensureCsrfToken();
      if (token) originalRequest.headers["X-CSRF-Token"] = token;
      return api(originalRequest);
    }

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isNoRefresh
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Plain axios bypasses the `api` request interceptor, so attach the CSRF
        // token by hand — the backend rejects POSTs without it (403).
        const csrf = await ensureCsrfToken();
        const storedRefresh = await nativeReadRefreshToken();
        const refreshRes = await axios.post(
          `${API_BASE_URL}/api/auth/refresh-token`,
          storedRefresh ? { refreshToken: storedRefresh } : {},
          {
            withCredentials: true,
            headers: {
              ...(csrf ? { "X-CSRF-Token": csrf } : {}),
              ...(IS_NATIVE_APP ? { "X-Client-Platform": "capacitor" } : {}),
            },
          },
        );
        if (refreshRes.data?.refreshToken) {
          await nativeStoreRefreshToken(refreshRes.data.refreshToken);
        }
        // Keep the new access token in memory only (iOS Safari ITP Bearer fallback).
        if (refreshRes.data?.accessToken) {
          setAccessToken(refreshRes.data.accessToken);
        }
        processQueue(null, null);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Session truly rejected (not a transient network failure): drop
        // local credentials so a dead refresh token is not kept around.
        if ([401, 403].includes(refreshError.response?.status)) {
          clearSessionTokens();
        }

        // Refresh failed — only redirect to /login for protected data calls,
        // not for profile checks (those are just hydration probes).
        const noRedirectPaths = [
          "/api/auth/profile",
          "/api/auth/login",
          "/api/auth/register",
          "/api/auth/refresh-token",
        ];
        const isNoRedirect = noRedirectPaths.some((p) => url.includes(p));
        const alreadyOnAuth =
          window.location.pathname === "/login" ||
          window.location.pathname === "/register";

        // Grace period: on mobile (iOS Safari ITP), cookies can take a few seconds
        // to be sent after login. If we're within 25 seconds of login, skip the
        // redirect and let the page recover naturally on the next request.
        const loginTime = Number(sessionStorage.getItem("authLoginTime") || 0);
        const withinGracePeriod = loginTime && Date.now() - loginTime < 120_000;

        if (!isNoRedirect && !alreadyOnAuth && !withinGracePeriod) {
          window.location.href = "/login";
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.status === 401) {
      // Reached here only for login/register/refresh-token endpoints — let callers handle it.
    } else if (error.response?.status === 413) {
      // Payload too large
      console.error(
        "Payload too large - consider reducing image sizes or number of images",
      );
      return Promise.reject(
        new Error(
          "Files too large. Please reduce image sizes or upload fewer images.",
        ),
      );
    } else if (error.response?.status === 429) {
      // Rate limited
      console.error("Rate limit exceeded");
      return Promise.reject(
        new Error(
          error.response?.data?.error ||
            "Too many requests. Please try again later.",
        ),
      );
    } else if (error.code === "ECONNABORTED") {
      // Timeout error
      console.error("Request timeout - consider reducing payload size");
      return Promise.reject(
        new Error(
          "Upload timeout. Please try with smaller images or fewer files.",
        ),
      );
    }

    return Promise.reject(error);
  },
);

export default api;
