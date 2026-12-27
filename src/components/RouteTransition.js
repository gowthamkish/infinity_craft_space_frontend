import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Native-feeling route transition, mobile only (CSS gates it to <=768px).
//
// Deliberately an opacity fade on <main>, not a slide/transform and not
// the View Transitions API:
//  - transform on an ancestor breaks position:fixed/sticky children
//    (listing sticky search, PDP sticky CTA) mid-animation;
//  - View Transitions would need to intercept every navigation (links,
//    navigate(), Android back) and fight ScrollToTop's pre-paint scroll
//    handling + POP restoration.
// POP (back/forward) gets no animation at all, so Back returns instantly
// to the restored scroll position. Search-only changes (filters) and the
// initial load are also untouched. prefers-reduced-motion disables it
// in CSS.
export default function RouteTransition() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevPathRef = useRef(null);

  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = location.pathname;
    if (!prev || prev === location.pathname) return undefined;
    if (navigationType === "POP") return undefined;
    if (typeof document === "undefined") return undefined;
    if (!window.matchMedia("(max-width: 768px)").matches) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const root = document.documentElement;
    root.setAttribute("data-route-transition", "enter");
    const timer = setTimeout(() => root.removeAttribute("data-route-transition"), 320);
    return () => {
      clearTimeout(timer);
      root.removeAttribute("data-route-transition");
    };
  }, [location.pathname, navigationType]);

  return null;
}
