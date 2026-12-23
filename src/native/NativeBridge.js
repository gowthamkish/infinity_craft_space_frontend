import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Mounts native-shell behaviour (back button, deep links, splash, push)
// only inside the Capacitor app. On web this renders nothing and the
// native module is never downloaded.
export default function NativeBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    let cleanup;
    let cancelled = false;
    try {
      if (window.Capacitor?.isNativePlatform?.()) {
        import("./native").then((m) =>
          m.initNative({ navigate }).then((fn) => {
            if (cancelled) fn();
            else cleanup = fn;
          }),
        ).catch(() => {});
      }
    } catch { /* web */ }
    return () => { cancelled = true; cleanup?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export const IS_NATIVE_APP = (() => {
  try { return !!window.Capacitor?.isNativePlatform?.(); }
  catch { return false; }
})();
