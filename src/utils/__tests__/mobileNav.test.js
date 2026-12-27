import { describe, it, expect } from "vitest";
import {
  shouldShowBottomNav,
  activeTabFor,
  badgeLabel,
  cartItemCount,
  BOTTOM_NAV_TABS,
} from "../mobileNav";

describe("mobile bottom nav", () => {
  it("has the five shopping tabs in order", () => {
    expect(BOTTOM_NAV_TABS.map((t) => t.id)).toEqual([
      "home", "categories", "wishlist", "cart", "account",
    ]);
  });

  it("shows on browsing screens", () => {
    for (const p of ["/", "/products", "/categories", "/wishlist", "/cart", "/account", "/blog"]) {
      expect(shouldShowBottomNav(p)).toBe(true);
    }
  });

  it("hides where a sticky CTA or task flow owns the bottom edge", () => {
    for (const p of ["/checkout", "/login", "/register", "/forgot-password",
      "/admin/orders", "/product/crochet-bouquet", "/delete-account"]) {
      expect(shouldShowBottomNav(p)).toBe(false);
    }
  });

  it("does not hide lookalike routes", () => {
    expect(shouldShowBottomNav("/products")).toBe(true);
    expect(shouldShowBottomNav("/cartoon")).toBe(true);
  });

  it("resolves the active tab", () => {
    expect(activeTabFor("/")).toBe("home");
    expect(activeTabFor("/categories")).toBe("categories");
    expect(activeTabFor("/products", "?category=Hoops")).toBe("categories");
    expect(activeTabFor("/category/embroidery-hoops")).toBe("categories");
    expect(activeTabFor("/products")).toBeNull();
    expect(activeTabFor("/wishlist")).toBe("wishlist");
    expect(activeTabFor("/cart")).toBe("cart");
    expect(activeTabFor("/orders")).toBe("account");
  });

  it("formats badges", () => {
    expect(badgeLabel(0)).toBeNull();
    expect(badgeLabel(3)).toBe("3");
    expect(badgeLabel(150)).toBe("99+");
    expect(cartItemCount([{ quantity: 2 }, { quantity: 1 }, {}])).toBe(3);
    expect(cartItemCount()).toBe(0);
  });
});
