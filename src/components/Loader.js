import "./Loader.css";

/**
 * BrandLoader — Infinity Craft Space mark inside a drawing maroon/gold ring.
 * size: "sm" | "md" (default) | "lg"
 */
export function BrandLoader({ size = "md", label = "Loading" }) {
  const cls = `loader-brand${size === "sm" ? " loader-brand--sm" : size === "lg" ? " loader-brand--lg" : ""}`;
  return (
    <div className={cls} role="status" aria-label={label}>
      <svg className="loader-brand__ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <circle className="loader-brand__track" cx="50" cy="50" r="44" />
        <circle className="loader-brand__arc loader-brand__arc--maroon" cx="50" cy="50" r="44" />
        <circle className="loader-brand__arc loader-brand__arc--gold" cx="50" cy="50" r="44" />
      </svg>
      <img className="loader-brand__logo" src="/icons/icon-192.png" alt="" aria-hidden="true" width="48" height="48" />
      <span className="loader-brand__spark" aria-hidden="true" />
    </div>
  );
}

/** OrbitLoader kept as alias so every existing screen gets the brand loader. */
export function OrbitLoader({ size = "md", label }) {
  return <BrandLoader size={size} label={label} />;
}

/**
 * DotsLoader — three bouncing maroon/gold dots (button / inline loading)
 * Inherits currentColor context via CSS variables; subtle in buttons.
 */
export function DotsLoader({ size = "md", label = "Loading" }) {
  const cls = `loader-dots${size === "sm" ? " loader-dots--sm" : size === "lg" ? " loader-dots--lg" : ""}`;
  return (
    <span className={cls} role="status" aria-label={label}>
      <span className="loader-dots__dot" />
      <span className="loader-dots__dot" />
      <span className="loader-dots__dot" />
    </span>
  );
}

/** BarsLoader — five animated bars (filter panel / narrow areas) */
export function BarsLoader({ size = "md", label = "Loading" }) {
  const cls = `loader-bars${size === "sm" ? " loader-bars--sm" : ""}`;
  return (
    <div className={cls} role="status" aria-label={label}>
      <div className="loader-bars__bar" />
      <div className="loader-bars__bar" />
      <div className="loader-bars__bar" />
      <div className="loader-bars__bar" />
      <div className="loader-bars__bar" />
    </div>
  );
}

/**
 * PageLoader — full-page / section / card loading with brand mark + label.
 * variant: "page" | "section" | "card"
 */
export function PageLoader({ label = "Loading…", sublabel, variant = "page" }) {
  const cls = `loader-page${variant === "section" ? " loader-page--section" : variant === "card" ? " loader-page--card" : ""}`;
  return (
    <div className={cls} role="status" aria-label={label || "Loading"}>
      <BrandLoader size={variant === "card" ? "sm" : "lg"} label={label || "Loading"} />
      {label && <p className="loader-label">{label}</p>}
      {sublabel && <p className="loader-sublabel">{sublabel}</p>}
      <span className="loader-page__bar" aria-hidden="true"><span /></span>
    </div>
  );
}

/** RouteLoader — ProtectedRoute / AdminRoute while checking auth */
export function RouteLoader() {
  return (
    <div className="loader-route" role="status" aria-label="Verifying access">
      <BrandLoader size="lg" label="Verifying access" />
      <p className="loader-label">Verifying access…</p>
      <span className="loader-page__bar" aria-hidden="true"><span /></span>
    </div>
  );
}
