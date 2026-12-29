// Google sign-in client helpers.
//
// Web / mobile web: Google Identity Services (GIS) renders the official
// button and hands us an ID token, which the backend verifies.
// Android app: GIS cannot run in a WebView, so the button opens the
// backend start URL in the system browser; the backend deep-links back
// with a one-time code (com.infinitycraftspace.app://auth?code=...),
// which native.js routes to /auth/google/callback for exchange.

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

export const isGoogleConfigured = () => Boolean(GOOGLE_CLIENT_ID);

/**
 * Parse the app deep link. Returns { code } / { error } / null.
 * Pure + unit-tested; native.js uses it for appUrlOpen events.
 */
export function parseGoogleAuthDeepLink(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "com.infinitycraftspace.app:") return null;
    // com.infinitycraftspace.app://auth?code=... -> host "auth"
    if (u.host !== "auth" && u.pathname !== "/auth" && u.pathname !== "auth") {
      return null;
    }
    const code = u.searchParams.get("code");
    const error = u.searchParams.get("error");
    if (code) return { code };
    if (error) return { error };
    return { error: "Google sign-in was cancelled." };
  } catch {
    return null;
  }
}

/** In-app route for a parsed deep link. */
export function googleCallbackRoute(parsed) {
  if (!parsed) return null;
  if (parsed.code) {
    return `/auth/google/callback?code=${encodeURIComponent(parsed.code)}`;
  }
  return `/login?googleError=${encodeURIComponent(parsed.error || "Google sign-in failed.")}`;
}

let gisPromise = null;

/** Load the GIS script once (web only). Resolves to window.google. */
export function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () =>
        window.google?.accounts?.id
          ? resolve(window.google)
          : reject(new Error("Google sign-in unavailable"));
      script.onerror = () => {
        gisPromise = null;
        reject(new Error("Google sign-in unavailable"));
      };
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}
