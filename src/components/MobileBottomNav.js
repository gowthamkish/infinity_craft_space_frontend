import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { FiHome, FiGrid, FiHeart, FiShoppingCart, FiUser } from "react-icons/fi";
import { useGetWishlistQuery } from "../services/accountApi";
import {
  BOTTOM_NAV_TABS,
  shouldShowBottomNav,
  activeTabFor,
  badgeLabel,
  cartItemCount,
} from "../utils/mobileNav";

const ICONS = {
  home: FiHome,
  categories: FiGrid,
  wishlist: FiHeart,
  cart: FiShoppingCart,
  account: FiUser,
};

// Native-feeling bottom navigation for mobile viewports (CSS hides it
// above 768px, so desktop is untouched). Real <Link>s keep it crawlable
// and preserve Android back-button history behaviour.
export default function MobileBottomNav() {
  const { pathname, search } = useLocation();
  const cartItems = useSelector((s) => s.cart.items);
  const isAuthenticated = useSelector((s) => !!s.auth.user);
  // Wishlist API is authenticated-only; guests get no badge.
  const { data: wishlist } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });

  if (!shouldShowBottomNav(pathname)) return null;

  const active = activeTabFor(pathname, search);
  const badges = {
    cart: badgeLabel(cartItemCount(cartItems)),
    wishlist: badgeLabel(wishlist?.length),
  };

  const onTap = () => {
    // Haptic tick inside the Capacitor app; no-op on web. Dynamic import
    // keeps the native module out of the web bundle path.
    import("../native/native").then((m) => m.hapticTap()).catch(() => {});
  };

  return (
    <nav className="m-bottom-nav" aria-label="Primary">
      {BOTTOM_NAV_TABS.map((tab) => {
        const Icon = ICONS[tab.id];
        const badge = badges[tab.id];
        const isActive = active === tab.id;
        return (
          <Link
            key={tab.id}
            to={tab.path}
            onClick={onTap}
            className={`m-bottom-nav__tab${isActive ? " is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
            aria-label={badge ? `${tab.label}, ${badge} items` : tab.label}
          >
            <span className="m-bottom-nav__icon">
              <Icon size={22} aria-hidden="true" />
              {badge && <span className="m-bottom-nav__badge" aria-hidden="true">{badge}</span>}
            </span>
            <span className="m-bottom-nav__label">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
