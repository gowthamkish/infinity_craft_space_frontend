# Frontend security hardening — 2026-12-29 audit follow-up

Implemented (branch `fix/security-hardening`):

- **Access token memory-only** (`src/api/tokenStore.js`): no longer written
  to `sessionStorage`; legacy copies are purged on startup/logout. The
  Bearer fallback for iOS Safari ITP still works from memory. On reload
  the session is restored by exchanging the httpOnly refresh cookie
  (axios 401 interceptor on the profile hydration call); in the app the
  native-stored refresh token is used the same way.
- **Native refresh token**: cleared from Capacitor Preferences on every
  logout path (manual, idle auto-logout, account deletion — all funnel
  through `clearSessionTokens()`), `android:allowBackup="false"` plus
  `backup_rules.xml` / `data_extraction_rules.xml` excluding all app data
  from cloud backup and device transfer.
- **CSP**: `script-src` no longer has `'unsafe-inline'` (inline scripts
  moved to `public/head-bootstrap.js`) and cdnjs is removed entirely.
  `style-src 'unsafe-inline'` **remains**: MUI/emotion inject `<style>`
  tags and the app uses inline style attributes throughout; removing it
  needs nonce plumbing through the render tree (deferred).
- **Phone input**: cdnjs intl-tel-input (no SRI, on the checkout page)
  replaced with a local fixed `+91` input; same validation.
- **Analytics**: GA script loads lazily on the first non-sensitive page
  view and never on `/admin`, `/checkout`, `/auth/*`; page views are
  suppressed there; every event sends `page_location`/`page_path` with
  query + hash stripped. Vercel Analytics `beforeSend` does the same.
  Deliberate e-commerce events (begin_checkout, purchase, …) still fire
  from checkout with the stripped location — they carry no URL query
  data. If GA has not loaded before checkout (direct entry), those
  events queue and only send if a later public page view loads GA.
- **Google deep link**: app generates a PKCE `code_verifier`, sends
  `?code_challenge=<sha256>&code_challenge_method=S256` to
  `/api/auth/google/start`, and sends `{ code, code_verifier }` to
  `/api/auth/google/exchange`. The code is stripped from the callback
  URL via `history.replaceState` immediately. **Backend must store the
  challenge with the one-time code and verify the verifier on exchange**
  (treating a missing challenge as legacy-app flow).
- **xlsx CVE**: SheetJS `xlsx` 0.18.5 removed; admin bulk import/export
  uses lazy-loaded ExcelJS. Import capped at 5 MB / 500 rows. Legacy
  `.xls` no longer accepted (save as `.xlsx`/`.csv`). CSV unchanged.
  ExcelJS adds a ~937 kB chunk loaded only on the bulk-import screen.
- **HSTS**: `max-age=31536000; includeSubDomains` (no preload).

Deferred, with reasons:

- **Secure native storage plugin** for the refresh token: Preferences is
  plaintext SharedPreferences. Adding a new native plugin without a
  device test risks crash-on-launch (see push-notifications removal);
  do it in a change that ships with a device-tested build. Current
  mitigations: logout clear, backup exclusion, backend rotation/revoke.
- **`style-src 'unsafe-inline'`** removal: needs emotion/MUI nonce
  support wired through SSR-less rendering; revisit if a nonce can be
  injected per-response (Vercel static hosting cannot).
