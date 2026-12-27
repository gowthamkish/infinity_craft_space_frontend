import React from "react";

// Fixed overlay spinner for pull-to-refresh. Rendered only while pulling
// or refreshing; positioned with transform so it never shifts layout.
// Styling (incl. prefers-reduced-motion) lives in premiumMobile.css.
export default function PullToRefreshIndicator({ offset = 0, refreshing = false, progress = 0 }) {
  if (!refreshing && offset <= 0) return null;
  return (
    <div
      className={`m-ptr${refreshing ? " is-refreshing" : ""}`}
      style={{ transform: `translate(-50%, ${Math.max(0, offset - 44)}px)` }}
      role="status"
      aria-live="polite"
      aria-label={refreshing ? "Refreshing" : progress >= 1 ? "Release to refresh" : "Pull to refresh"}
    >
      <span
        className="m-ptr__spinner"
        style={refreshing ? undefined : { transform: `rotate(${Math.round(progress * 270)}deg)`, opacity: 0.35 + progress * 0.65 }}
        aria-hidden="true"
      />
    </div>
  );
}
