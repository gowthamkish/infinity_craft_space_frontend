// Mobile bottom-navigation routing rules (pure, unit-tested).
// The bar shows on mobile viewports (CSS) for shopping/browsing screens and
// hides where it would duplicate a sticky CTA or distract from a task:
// checkout (sticky pay bar), auth, admin, and product detail (sticky
// Add to Cart / Buy Now bar).

export const BOTTOM_NAV_TABS = [
  { id: "home", label: "Home", path: "/" },
  { id: "categories", label: "Categories", path: "/categories" },
  { id: "wishlist", label: "Wishlist", path: "/wishlist" },
  { id: "cart", label: "Cart", path: "/cart" },
  { id: "account", label: "Account", path: "/account" },
];

const HIDDEN_PREFIXES = [
  "/checkout",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-security",
  "/setup-security-questions",
  "/admin",
  "/product/", // PDP has its own sticky action bar
  "/delete-account",
];

export function shouldShowBottomNav(pathname = "/") {
  return !HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`),
  );
}

export function activeTabId(pathname = "/") {
  if (pathname === "/" || pathname === "/home") return "home";
  if (pathname.startsWith("/categories") || pathname.startsWith("/category/")) return "categories";
  if (pathname.startsWith("/wishlist")) return "wishlist";
  if (pathname.startsWith("/cart")) return "cart";
  if (pathname.startsWith("/account") || pathname.startsWith("/orders") || pathname.startsWith("/track")) {
    return "account";
  }
  // Product listing is reached from Categories/Home; keep Categories lit
  // when a category filter is present is handled by the caller via search.
  return null;
}

export function activeTabFor(pathname = "/", search = "") {
  if (pathname === "/products" && /(?:^|[?&])category=/.test(search)) return "categories";
  return activeTabId(pathname);
}

/** Badge label: hide at 0, cap at 99+. */
export function badgeLabel(count) {
  const n = Number(count) || 0;
  if (n <= 0) return null;
  return n > 99 ? "99+" : String(n);
}

export function cartItemCount(items = []) {
  return items.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
}
