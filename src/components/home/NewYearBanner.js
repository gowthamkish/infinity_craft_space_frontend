import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiGift, FiX } from "react-icons/fi";
import { getNewYearBanner } from "../../utils/festivals";

// CSS-only confetti pieces (no images). Positions/delays are fixed so the
// banner renders identically every load — no layout shift.
const CONFETTI = [
  { left: "4%", delay: "0s", tone: "gold", shape: "dot" },
  { left: "11%", delay: "1.2s", tone: "cream", shape: "bar" },
  { left: "19%", delay: "0.6s", tone: "rose", shape: "dot" },
  { left: "28%", delay: "1.8s", tone: "gold", shape: "bar" },
  { left: "71%", delay: "0.9s", tone: "cream", shape: "dot" },
  { left: "79%", delay: "0.3s", tone: "gold", shape: "bar" },
  { left: "87%", delay: "1.5s", tone: "rose", shape: "dot" },
  { left: "94%", delay: "0.7s", tone: "gold", shape: "dot" },
];

const dismissKey = (year) => `ics_new_year_banner_dismissed_${year}`;

/**
 * Attractive Happy New Year banner for the home page.
 * Shows 27 Dec – 7 Jan (see getNewYearBanner), then auto-expires.
 * Dismissal is remembered per year, so next year's banner still appears.
 */
export default function NewYearBanner() {
  const banner = getNewYearBanner();
  const [dismissed, setDismissed] = useState(() => {
    if (!banner) return true;
    try {
      return window.localStorage.getItem(dismissKey(banner.year)) === "1";
    } catch {
      return false; // storage unavailable (private mode) — still show
    }
  });

  if (!banner || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(dismissKey(banner.year), "1");
    } catch {
      /* dismissal still applies for this visit */
    }
  };

  return (
    <section className="hm-newyear" aria-label={`Happy New Year ${banner.year}`}>
      <span className="hm-newyear-sparkles" aria-hidden="true" />
      {CONFETTI.map((piece, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`hm-newyear-confetti hm-newyear-confetti--${piece.tone} hm-newyear-confetti--${piece.shape}`}
          style={{ left: piece.left, animationDelay: piece.delay }}
        />
      ))}
      <div className="hm-newyear-inner">
        <span className="hm-newyear-badge" aria-hidden="true">
          <FiGift size={20} />
        </span>
        <div className="hm-newyear-copy">
          <p className="hm-newyear-title">
            {banner.phase === "eve" ? "Wishing you a Happy" : "Happy"}{" "}
            <span className="hm-newyear-year">New Year {banner.year}</span>!
          </p>
          <p className="hm-newyear-sub">
            Start the year with something handmade — personalised gifts, crafted with love in India.
          </p>
        </div>
        <Link to="/products" className="hm-newyear-cta">
          Shop handmade gifts <FiArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <button
        type="button"
        className="hm-newyear-close"
        onClick={dismiss}
        aria-label="Dismiss New Year banner"
      >
        <FiX size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
