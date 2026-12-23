import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./RouteProgressBar.css";

/**
 * Slim top progress bar for route changes.
 *
 * Why this exists: React Router v7 wraps location updates in
 * React.startTransition (BrowserRouter default), so while a lazy route chunk
 * loads, React keeps showing the *previous* page and the Suspense fallback
 * never appears. The click looks like it did nothing, then the page jumps.
 *
 * Detection: `useLocation()` only changes once the new route commits, so it
 * can't signal the start. The history push, however, happens synchronously
 * inside navigate()/Link clicks — wrapping pushState/replaceState (plus
 * popstate for back/forward) gives an instant "navigation started" signal,
 * and the location change gives "committed".
 *
 * Behaviour: appears only if the navigation takes >120ms (fast navs never
 * flash it), stays at least 300ms once shown, and force-completes after 12s
 * so it can never get stuck (e.g. a navigation that never commits).
 */
const SHOW_DELAY_MS = 120;
const MIN_VISIBLE_MS = 300;
const FAILSAFE_MS = 12_000;

export default function RouteProgressBar() {
  const location = useLocation();
  const [phase, setPhase] = useState("idle"); // idle | active | completing
  const phaseRef = useRef("idle");
  const committedRef = useRef(null); // pathname+search of the committed route
  const pendingRef = useRef(false); // navigation started, not yet committed
  const shownAtRef = useRef(0);
  const timersRef = useRef([]);
  const completeRef = useRef(null);

  const setPhaseBoth = (next) => {
    phaseRef.current = next;
    setPhase(next);
  };

  useEffect(() => {
    const timers = timersRef.current;
    const later = (fn, ms) => {
      const t = setTimeout(fn, ms);
      timers.push(t);
      return t;
    };
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
    };

    const complete = () => {
      pendingRef.current = false;
      clearTimers();
      if (phaseRef.current === "idle") return; // fast nav — never showed
      const remaining = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAtRef.current));
      later(() => {
        setPhaseBoth("completing");
        later(() => setPhaseBoth("idle"), 300);
      }, remaining);
    };

    const start = (target) => {
      if (!target || target === committedRef.current) return;
      pendingRef.current = true;
      if (phaseRef.current !== "idle") {
        // Chained navigation: keep the bar up and re-arm the failsafe. If it
        // was mid-fade-out, bring it back to fully visible.
        clearTimers();
        if (phaseRef.current === "completing") {
          shownAtRef.current = Date.now();
          setPhaseBoth("active");
        }
        later(complete, FAILSAFE_MS);
        return;
      }
      clearTimers();
      later(() => {
        if (!pendingRef.current) return;
        shownAtRef.current = Date.now();
        setPhaseBoth("active");
      }, SHOW_DELAY_MS);
      later(complete, FAILSAFE_MS);
    };

    // Expose to the location effect below without re-subscribing history.
    completeRef.current = complete;

    const { pushState, replaceState } = window.history;
    const wrap = (original) =>
      function wrappedHistory(state, title, url) {
        const result = original.apply(this, arguments);
        if (url != null) {
          try {
            const u = new URL(url, window.location.href);
            if (u.origin === window.location.origin) start(u.pathname + u.search);
          } catch {
            /* unparseable URL — ignore */
          }
        }
        return result;
      };
    const wrappedPush = wrap(pushState);
    const wrappedReplace = wrap(replaceState);
    window.history.pushState = wrappedPush;
    window.history.replaceState = wrappedReplace;

    const onPopState = () =>
      start(window.location.pathname + window.location.search);
    window.addEventListener("popstate", onPopState);

    return () => {
      clearTimers();
      if (window.history.pushState === wrappedPush) window.history.pushState = pushState;
      if (window.history.replaceState === wrappedReplace) window.history.replaceState = replaceState;
      window.removeEventListener("popstate", onPopState);
      if (completeRef.current === complete) completeRef.current = null;
    };
  }, []);

  // Location change = new route committed (chunk loaded, page mounted).
  useEffect(() => {
    const current = location.pathname + location.search;
    if (committedRef.current === null) {
      committedRef.current = current; // initial route — nothing to complete
      return;
    }
    if (current !== committedRef.current) {
      committedRef.current = current;
      completeRef.current?.();
    }
  }, [location.pathname, location.search]);

  if (phase === "idle") return null;
  return (
    <div
      className={`route-progress${phase === "completing" ? " route-progress--completing" : ""}`}
      role="progressbar"
      aria-label="Loading page"
      aria-busy={phase === "active"}
    />
  );
}
