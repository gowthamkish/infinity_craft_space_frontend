import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Scroll management for route changes. Render <ScrollToTop /> inside
 * <Router> (it needs router context and renders nothing).
 *
 * Behaviour:
 *  - PUSH / REPLACE to a new page: jump to the top *before paint*
 *    (useLayoutEffect). The old useEffect version let the browser paint
 *    one frame at the previous scroll offset — clamped to the bottom of
 *    the (still short, lazy-loading) new document — which read as
 *    "scroll suddenly goes to the bottom", and native scroll anchoring
 *    could then keep dragging the viewport as async sections mounted.
 *  - POP (back / forward): restore the scroll position saved for that
 *    history entry, so Back from a product returns to the same spot in
 *    the listing. Positions are keyed by location.key and saved
 *    continuously on scroll; a sessionStorage mirror (written on
 *    navigation-away / pagehide, not per scroll event) makes restore
 *    survive a reload.
 *  - Hash links: scroll to the anchor element once it exists (lazy
 *    routes mount after the location change), retrying briefly.
 *  - Search-only changes (listing filters, blog tags): leave scroll
 *    alone on PUSH/REPLACE — the user is interacting in-page. On POP,
 *    restore that entry's saved position.
 *  - Initial load: leave scroll alone (reload keeps the browser's
 *    restored position), except for a #hash target.
 *
 * history.scrollRestoration is set to "manual" so the browser never
 * fights this: with "auto" it restored/clamped positions itself before
 * React committed, another source of bottom-jumps on Back.
 *
 * Restores/anchors retry for a bounded window while async content
 * (lazy chunk, API data, images) grows the document to a height that
 * can actually hold the target offset. Any user scroll input
 * (wheel / touch / pointer / keys) cancels the retry immediately —
 * we never fight the user.
 */

const STORAGE_KEY = "ics:scroll-positions";
const MAX_SAVED = 60;
const RESTORE_WINDOW_MS = 600;
const HASH_WINDOW_MS = 1200;

// Module-level so positions survive a remount of this component.
const positions = new Map();
let storageLoaded = false;

function loadFromStorage() {
  if (storageLoaded) return;
  storageLoaded = true;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    for (const [key, y] of Object.entries(JSON.parse(raw))) {
      if (typeof y === "number" && y >= 0 && !positions.has(key)) {
        positions.set(key, y);
      }
    }
  } catch {
    /* storage unavailable (private mode etc.) — in-memory map still works */
  }
}

function savePosition(key, y) {
  if (!key || typeof y !== "number" || Number.isNaN(y)) return;
  // delete+set refreshes insertion order so trimming drops the stalest.
  positions.delete(key);
  positions.set(key, Math.max(0, y));
  while (positions.size > MAX_SAVED) {
    positions.delete(positions.keys().next().value);
  }
}

function persistPositions() {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Object.fromEntries(positions)),
    );
  } catch {
    /* ignore — restore just won't survive reload */
  }
}

/**
 * Pure decision: what should happen to scroll for this navigation?
 * prev/next: { pathname, search, hash } (prev null on first render).
 * Returns { type: "none" | "top" | "restore" | "hash", y? }.
 */
export function resolveScrollAction({ navType, prev, next, savedY }) {
  const hasSaved = typeof savedY === "number";

  if (!prev) {
    // First render: preserve reload restoration; only honour a #hash.
    return next.hash ? { type: "hash" } : { type: "none" };
  }

  const samePage = prev.pathname === next.pathname && prev.hash === next.hash;
  if (samePage) {
    if (prev.search === next.search) {
      // Clicking a link to the exact page you're on (e.g. logo on home).
      return navType === "PUSH" ? { type: "top" } : { type: "none" };
    }
    // Search-only change: filters/tags edited in-page, or Back/Forward
    // between filter states.
    return navType === "POP" && hasSaved
      ? { type: "restore", y: savedY }
      : { type: "none" };
  }

  if (next.hash && !(navType === "POP" && hasSaved)) {
    // Anchor target wins, except Back/Forward where the exact saved
    // position is more faithful than the anchor.
    return { type: "hash" };
  }

  if (navType === "POP") {
    return hasSaved ? { type: "restore", y: savedY } : { type: "top" };
  }

  return { type: "top" };
}

function instantScrollTo(y) {
  // html { scroll-behavior: smooth } would animate programmatic resets;
  // jump instantly, then hand the stylesheet value back.
  const root = document.documentElement;
  const prev = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, y);
  root.style.scrollBehavior = prev;
}

function maxScrollY() {
  return Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
}

/**
 * Run `attempt` now and retry on rAF/timeouts until it reports done or
 * the window expires. Cancels on user scroll input. Returns a cancel fn.
 * attempt(deadlineReached) -> true when finished.
 */
function retryUntil(attempt, windowMs, onDone) {
  let cancelled = false;
  let raf = 0;
  const timers = [];
  const started = performance.now();

  // reason: "done" | "user" (scroll input) | "cleanup" (navigated away)
  const stop = (reason) => {
    if (cancelled) return;
    cancelled = true;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    window.removeEventListener("wheel", onUserInput);
    window.removeEventListener("touchstart", onUserInput);
    window.removeEventListener("pointerdown", onUserInput);
    window.removeEventListener("keydown", onUserInput);
    onDone?.(reason);
  };
  const onUserInput = () => stop("user");

  const run = () => {
    if (cancelled) return;
    const expired = performance.now() - started >= windowMs;
    if (attempt(expired) || expired) {
      stop("done");
      return;
    }
    raf = requestAnimationFrame(run);
  };

  // Any deliberate scroll input means the user has taken over.
  window.addEventListener("wheel", onUserInput, { passive: true });
  window.addEventListener("touchstart", onUserInput, { passive: true });
  window.addEventListener("pointerdown", onUserInput, { passive: true });
  window.addEventListener("keydown", onUserInput);

  run();
  // rAF pauses in background tabs; a deadline timer guarantees the
  // final clamped attempt still happens.
  timers.push(setTimeout(run, windowMs + 50));
  return () => stop("cleanup");
}

export default function ScrollToTop() {
  const location = useLocation();
  const navType = useNavigationType();
  const prevRef = useRef(null);
  const currentKeyRef = useRef(location.key);
  const restoringRef = useRef(false);

  // Take over restoration from the browser + save positions continuously.
  useEffect(() => {
    loadFromStorage();
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const onScroll = () => {
      // While a restore retry is in flight the offset is intermediate
      // (clamped to a still-growing document); don't record it.
      if (restoringRef.current) return;
      savePosition(currentKeyRef.current, window.scrollY);
    };
    const onPageHide = () => {
      savePosition(currentKeyRef.current, window.scrollY);
      persistPositions();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
      persistPositions();
    };
  }, []);

  // Decide + apply before paint, so the new page never paints at the
  // old/clamped offset.
  useLayoutEffect(() => {
    loadFromStorage();
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const prev = prevRef.current;
    const next = {
      pathname: location.pathname,
      search: location.search,
      hash: location.hash,
    };
    prevRef.current = next;
    // Point the scroll saver at the new entry *before* any programmatic
    // scroll, so its scroll events are recorded against the new page,
    // not the one we just left.
    currentKeyRef.current = location.key;
    if (prev) persistPositions();

    const action = resolveScrollAction({
      navType,
      prev,
      next,
      savedY: positions.get(location.key),
    });

    if (action.type === "none") return undefined;

    if (action.type === "top") {
      instantScrollTo(0);
      savePosition(location.key, 0);
      return undefined;
    }

    restoringRef.current = true;
    const finish = (reason) => {
      restoringRef.current = false;
      // On cleanup the next page's DOM is already committed and scrollY
      // may be clamped to its height — don't overwrite the saved
      // position for the entry we're leaving with that clamped value.
      if (reason !== "cleanup") savePosition(location.key, window.scrollY);
    };

    let cancelRetry;
    if (action.type === "restore") {
      const target = action.y;
      cancelRetry = retryUntil((expired) => {
        if (maxScrollY() >= target - 1) {
          instantScrollTo(target);
          return true;
        }
        if (expired) {
          // Content never grew tall enough (e.g. fewer results now):
          // land as close as the document allows.
          instantScrollTo(Math.min(target, maxScrollY()));
          return true;
        }
        return false; // wait for async content; don't flash the bottom
      }, RESTORE_WINDOW_MS, finish);
    } else {
      // hash
      const id = decodeURIComponent(location.hash.slice(1));
      // New page + anchor: start from the top while the lazy route
      // mounts, rather than sitting at the old page's offset. Same-page
      // anchor changes jump straight from the current position.
      if (prev && prev.pathname !== next.pathname) instantScrollTo(0);
      cancelRetry = retryUntil((expired) => {
        const el = document.getElementById(id);
        if (!el) return expired; // give up quietly at the deadline
        const offset =
          parseFloat(
            getComputedStyle(document.documentElement).scrollPaddingTop,
          ) || 0;
        const y = el.getBoundingClientRect().top + window.scrollY - offset;
        if (Math.abs(window.scrollY - y) > 1) instantScrollTo(Math.max(0, y));
        // Keep re-aligning until the window ends: images/sections above
        // the anchor may still be loading and shifting it.
        return expired;
      }, HASH_WINDOW_MS, finish);
    }

    return () => {
      // Cancelling also runs `finish` (records wherever we landed).
      cancelRetry();
    };
  }, [location, navType]);

  return null;
}
