import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Reset scroll on navigation. INTEGRATOR: render <ScrollToTop /> inside
 * <Router> in App.js (it needs router context and renders nothing).
 * Hash links keep their anchor behaviour: if the URL has a #hash and the
 * target exists, scroll to it instead of the top.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    // html { scroll-behavior: smooth } would animate the reset; jump instantly.
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = prev;
  }, [pathname, hash]);

  return null;
}
