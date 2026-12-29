// Access-token storage: MEMORY ONLY (security audit 2026-12-29, item 4).
//
// The access token used to be mirrored into sessionStorage so it could be
// sent as a Bearer header when cross-site httpOnly cookies are blocked
// (iOS Safari ITP). Anything in web storage is readable by any script on
// the page, so an XSS or a compromised third-party script could steal a
// 2-hour token. Keeping it in a module variable keeps the Bearer fallback
// working for the lifetime of the page while removing it from storage.
//
// Session restore after a reload does NOT need the stored token: the
// httpOnly refresh cookie is exchanged via POST /api/auth/refresh-token
// (the axios 401 interceptor does this transparently on the profile
// hydration call), and in the Capacitor app the refresh token kept in
// native Preferences is used the same way.

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function clearAccessToken() {
  accessToken = null;
  // Purge copies left behind by older builds so an upgraded session does
  // not keep a readable token sitting in storage.
  try {
    sessionStorage.removeItem("_access_token");
  } catch {
    /* storage unavailable */
  }
}

// Run once at startup: drop any legacy persisted access token.
clearAccessToken();
