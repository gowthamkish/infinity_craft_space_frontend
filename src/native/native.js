// Native (Capacitor) integration layer.
//
// WEB-UNAFFECTED GUARANTEE: this module is only ever loaded via dynamic
// import() after isNativeApp() returns true, and every Capacitor plugin is
// itself dynamically imported. On the website none of this code is fetched
// or executed. Platform detection uses the bridge object the native shell
// injects (window.Capacitor), so even detection needs no Capacitor import.

export function isNativeApp() {
  try {
    return !!window.Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
}

export function nativePlatform() {
  try {
    return window.Capacitor?.getPlatform?.() || "web";
  } catch {
    return "web";
  }
}

const SITE_ORIGIN = "https://infinitycraftspace.com";

/** Canonical public URL for sharing from inside the app. */
export function canonicalUrl(pathname = window.location.pathname) {
  return `${SITE_ORIGIN}${pathname}`;
}

let initialised = false;

/**
 * Initialise native shell behaviour. Call once from inside the Router.
 * @param {{ navigate: Function, getPathname: () => string }} router
 * @returns {Promise<Function>} cleanup
 */
export async function initNative(router) {
  if (initialised || !isNativeApp()) return () => {};
  initialised = true;
  const cleanups = [];

  document.documentElement.classList.add("native-app", `native-${nativePlatform()}`);

  try {
    const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([
      import("@capacitor/status-bar"),
      import("@capacitor/splash-screen"),
    ]);
    await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    await StatusBar.setBackgroundColor({ color: "#f7f4ee" }).catch(() => {});
    // App shell is mounted by the time this runs; hide splash.
    await SplashScreen.hide().catch(() => {});
  } catch { /* plugins unavailable — app still works */ }

  try {
    const { App } = await import("@capacitor/app");

    // Android hardware back: go back in history, exit only at root.
    const back = await App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack && window.history.length > 1) window.history.back();
      else App.exitApp();
    });
    cleanups.push(() => back.remove());

    // Deep links: https://infinitycraftspace.com/product/123 opens in-app.
    const open = await App.addListener("appUrlOpen", ({ url }) => {
      try {
        const u = new URL(url);
        if (/(^|\.)infinitycraftspace\.com$/.test(u.hostname)) {
          router.navigate(`${u.pathname}${u.search}${u.hash}`);
        } else {
          openExternal(url);
        }
      } catch { /* ignore malformed */ }
    });
    cleanups.push(() => open.remove());
  } catch { /* ignore */ }

  // External links (social, maps, etc.) open in the system browser instead
  // of trapping the user in the WebView. Razorpay checkout is NOT a link —
  // it is an in-page iframe/script flow and is left alone.
  const onClick = (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (/^(https?:)?\/\//.test(href)) {
      try {
        const u = new URL(href, window.location.href);
        const ours = /(^|\.)infinitycraftspace\.com$/.test(u.hostname)
          || u.hostname === "localhost";
        if (!ours) {
          e.preventDefault();
          openExternal(u.href);
        }
      } catch { /* ignore */ }
    }
  };
  document.addEventListener("click", onClick, true);
  cleanups.push(() => document.removeEventListener("click", onClick, true));

  registerPushNotifications().catch(() => {});

  return () => cleanups.forEach((fn) => { try { fn(); } catch { /* ignore */ } });
}

export async function openExternal(url) {
  if (!isNativeApp()) { window.open(url, "_blank", "noopener"); return; }
  try {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url });
  } catch {
    window.open(url, "_blank", "noopener");
  }
}

/** Native share sheet with canonical URL; falls back to Web Share/clipboard. */
export async function shareProduct({ title, text, pathname }) {
  const url = canonicalUrl(pathname);
  if (isNativeApp()) {
    try {
      const { Share } = await import("@capacitor/share");
      await Share.share({ title, text, url, dialogTitle: title });
      return true;
    } catch { return false; /* cancelled */ }
  }
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return true; }
    catch { return false; }
  }
  return false;
}

export async function hapticTap() {
  if (!isNativeApp()) return;
  try {
    const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch { /* ignore */ }
}

/**
 * Push registration scaffold. Safe without Firebase/APNs config: permission
 * or registration failures are swallowed. When a token arrives it is sent
 * to the backend (POST /api/push/register) if reachable.
 * Setup: see docs/mobile-app.md (google-services.json / APNs key).
 */
export async function registerPushNotifications() {
  if (!isNativeApp()) return null;
  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt") perm = await PushNotifications.requestPermissions();
    if (perm.receive !== "granted") return null;

    return await new Promise((resolve) => {
      PushNotifications.addListener("registration", async ({ value }) => {
        try {
          const { API_BASE_URL } = await import("../api/axios");
          await fetch(`${API_BASE_URL}/api/push/register`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: value, platform: nativePlatform() }),
          });
        } catch { /* backend may not have endpoint yet */ }
        resolve(value);
      });
      PushNotifications.addListener("registrationError", () => resolve(null));
      PushNotifications.register().catch(() => resolve(null));
    });
  } catch {
    return null;
  }
}
