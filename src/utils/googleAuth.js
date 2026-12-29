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

// ── Device-bound deep link (PKCE-style, audit item 11) ─────────────────────
// The one-time code in the deep link used to be a bearer secret: anything
// that could trigger/open the link could exchange it. Now the app
// generates a random code_verifier before opening the system browser,
// sends only its SHA-256 challenge to the backend start URL, and presents
// the verifier when exchanging the code — so a leaked/intercepted code is
// useless without this device's verifier. The verifier is kept in native
// Preferences (it must survive the app being backgrounded/killed while
// the custom tab is open; it is not a credential on its own) and cleared
// after exchange. If WebCrypto is unavailable we proceed without a
// challenge rather than breaking sign-in (backend treats it as optional
// for older app builds).

const VERIFIER_KEY = "_google_code_verifier";

export function base64UrlEncode(bytes) {
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function generateCodeVerifier(randomBytes) {
  const bytes = randomBytes || crypto.getRandomValues(new Uint8Array(32));
  return base64UrlEncode(bytes);
}

export async function codeChallengeFor(verifier) {
  if (!verifier || !crypto?.subtle) return null;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return base64UrlEncode(new Uint8Array(digest));
}

async function verifierStorage() {
  try {
    if (window.Capacitor?.isNativePlatform?.()) {
      const { Preferences } = await import("@capacitor/preferences");
      return {
        get: async () => (await Preferences.get({ key: VERIFIER_KEY })).value,
        set: (v) => Preferences.set({ key: VERIFIER_KEY, value: v }),
        remove: () => Preferences.remove({ key: VERIFIER_KEY }),
      };
    }
  } catch { /* fall through to sessionStorage */ }
  return {
    get: async () => sessionStorage.getItem(VERIFIER_KEY),
    set: async (v) => sessionStorage.setItem(VERIFIER_KEY, v),
    remove: async () => sessionStorage.removeItem(VERIFIER_KEY),
  };
}

/** Create + store a verifier; returns the challenge to send to /google/start (or null). */
export async function beginGooglePkce() {
  try {
    const verifier = generateCodeVerifier();
    const challenge = await codeChallengeFor(verifier);
    if (!challenge) return null;
    await (await verifierStorage()).set(verifier);
    return challenge;
  } catch {
    return null;
  }
}

export async function readGoogleCodeVerifier() {
  try {
    return (await (await verifierStorage()).get()) || null;
  } catch {
    return null;
  }
}

export async function clearGoogleCodeVerifier() {
  try {
    await (await verifierStorage()).remove();
  } catch { /* ignore */ }
}
