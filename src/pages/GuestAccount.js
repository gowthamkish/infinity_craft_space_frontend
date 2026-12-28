import React from "react";
import { Link } from "react-router-dom";
import {
  FiBookOpen,
  FiChevronRight,
  FiHeart,
  FiMessageCircle,
  FiPackage,
  FiRefreshCcw,
  FiShield,
  FiShoppingBag,
} from "react-icons/fi";
import Header from "../components/Header";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";

// Guest landing for the Account tab (mobile bottom nav). Previously
// /account bounced guests straight to /login, so Sign Up and the
// links that used to live in the mobile drawer (Stories, policies,
// contact) had no obvious home once the drawer was removed.
const LINKS = [
  { to: "/products", label: "Shop all products", icon: FiShoppingBag },
  { to: "/wishlist", label: "My wishlist", icon: FiHeart },
  { to: "/blog", label: "Stories — Behind the Craft", icon: FiBookOpen },
  { to: "/contact-us", label: "Contact us", icon: FiMessageCircle },
  { to: "/return-policy", label: "Return policy", icon: FiRefreshCcw },
  { to: "/privacy-policy", label: "Privacy policy", icon: FiShield },
];

export default function GuestAccount() {
  return (
    <>
      <SEOHead
        title="Your Account | Infinity Craft Space"
        description="Sign in or create an account at Infinity Craft Space."
        url={`${SEO_CONFIG.SITE_URL}/account`}
        noindex
      />
      <Header />
      <main id="main-content" tabIndex={-1} className="m-screen">
        <h1 className="m-screen__title">Account</h1>
        <p className="m-screen__hint">
          Sign in to see your orders, addresses and saved wishlist — or
          create a free account. You can still browse and check out as a guest.
        </p>

        <div className="m-account-actions">
          <Link className="m-btn-primary m-btn-primary--block" to="/login">
            Login
          </Link>
          <Link className="m-btn-outline m-btn-outline--block" to="/register">
            Sign Up
          </Link>
        </div>

        <nav className="m-account-links" aria-label="Account and help links">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="m-account-links__item">
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
              <FiChevronRight size={16} aria-hidden="true" />
            </Link>
          ))}
          <span className="m-account-links__note">
            <FiPackage size={16} aria-hidden="true" />
            Ordered as a guest? Use the tracking link in your confirmation
            email, or sign in with the same email to see your orders.
          </span>
        </nav>
      </main>
    </>
  );
}
