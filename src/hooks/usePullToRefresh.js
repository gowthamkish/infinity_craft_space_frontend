import { useCallback, useEffect, useRef, useState } from "react";
import { dampedOffset, pullProgress, shouldTrigger, canStartPull, PTR_THRESHOLD } from "../utils/pullToRefresh";

// Pull-to-refresh for mobile screens (<=768px), no plugin required.
//
// Safety rules (see utils/pullToRefresh.js for the tested maths):
//  - Only engages when the page is scrolled to the very top and the
//    gesture is vertical; horizontal rails/carousels keep their touches.
//  - Never engages while a modal / bottom sheet / drawer is open, or when
//    the touch starts on a form field or a [data-ptr-ignore] region.
//  - preventDefault is called only once a pull is actually in progress,
//    so normal scrolling is untouched; scroll restoration and the Android
//    back button are unaffected (no history or scroll writes at all).
//  - The indicator is a fixed overlay — it cannot cause layout shift.

const IGNORE_SELECTOR =
  '[data-ptr-ignore], .hm-cats, .m-recent-rail, input, textarea, select, [contenteditable="true"]';
const MODAL_SELECTOR = '[aria-modal="true"], .MuiModal-root, .MuiDrawer-root';

function modalOpen() {
  return typeof document !== "undefined" && !!document.querySelector(MODAL_SELECTOR);
}

export function usePullToRefresh(onRefresh, { disabled = false } = {}) {
  const [offset, setOffsetState] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const gestureRef = useRef({ startX: 0, startY: 0, pulling: false, armed: false });
  const offsetRef = useRef(0);
  const refreshingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const setOffset = useCallback((value) => {
    offsetRef.current = value;
    setOffsetState(value);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const reset = () => {
      gestureRef.current.pulling = false;
      gestureRef.current.armed = false;
      setOffset(0);
    };

    const onTouchStart = (e) => {
      if (refreshingRef.current || disabledRef.current) return;
      if (e.touches.length !== 1) return;
      if (!window.matchMedia("(max-width: 768px)").matches) return;
      if (window.scrollY > 0) return;
      if (modalOpen()) return;
      if (e.target?.closest?.(IGNORE_SELECTOR)) return;
      const t = e.touches[0];
      gestureRef.current = { startX: t.clientX, startY: t.clientY, pulling: false, armed: true };
    };

    const onTouchMove = (e) => {
      const s = gestureRef.current;
      if (!s.armed || refreshingRef.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dy = t.clientY - s.startY;
      const dx = t.clientX - s.startX;
      if (!s.pulling) {
        if (!canStartPull({ scrollY: window.scrollY, dy, dx, disabled: disabledRef.current || modalOpen() })) {
          // A horizontal or upward gesture: hand the touch back entirely.
          if (Math.abs(dx) > 8 || dy < -8) s.armed = false;
          return;
        }
        s.pulling = true;
      }
      if (dy <= 0) { setOffset(0); return; }
      // We own this gesture now: stop the browser's own overscroll/reload.
      if (e.cancelable) e.preventDefault();
      setOffset(dampedOffset(dy));
    };

    const onTouchEnd = async () => {
      const s = gestureRef.current;
      if (!s.pulling) { reset(); return; }
      const finalOffset = offsetRef.current;
      s.pulling = false;
      s.armed = false;
      if (!shouldTrigger(finalOffset)) { setOffset(0); return; }
      refreshingRef.current = true;
      setRefreshing(true);
      setOffset(PTR_THRESHOLD);
      try {
        import("../native/native").then((m) => m.hapticTap()).catch(() => {});
        await onRefreshRef.current?.();
      } catch {
        /* refetch errors surface through the screens' own error states */
      } finally {
        refreshingRef.current = false;
        setRefreshing(false);
        setOffset(0);
      }
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", reset, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", reset);
    };
  }, [setOffset]);

  return { offset, refreshing, progress: pullProgress(offset) };
}
