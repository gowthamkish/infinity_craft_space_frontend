// Pull-to-refresh gesture maths (pure, unit-tested).
// The hook in hooks/usePullToRefresh.js owns the DOM listeners; every
// decision that can be wrong lives here.

export const PTR_THRESHOLD = 72; // px of damped pull needed to trigger
export const PTR_MAX_PULL = 110; // indicator travel cap
export const PTR_DAMPING = 0.45; // finger px → indicator px

/** Damped indicator offset for a raw downward finger travel (px). */
export function dampedOffset(dy) {
  if (!Number.isFinite(dy) || dy <= 0) return 0;
  return Math.min(PTR_MAX_PULL, dy * PTR_DAMPING);
}

/** 0..1 progress toward the trigger threshold. */
export function pullProgress(offset) {
  if (!Number.isFinite(offset) || offset <= 0) return 0;
  return Math.min(1, offset / PTR_THRESHOLD);
}

export function shouldTrigger(offset) {
  return Number.isFinite(offset) && offset >= PTR_THRESHOLD;
}

/**
 * May this touch gesture become a pull-to-refresh at all?
 * Only when the page is already scrolled to the very top, the gesture is
 * clearly vertical, and nothing (modal, bottom sheet, horizontal rail,
 * an in-flight refresh) has claimed the touch.
 */
export function canStartPull({ scrollY = 0, dy = 0, dx = 0, disabled = false } = {}) {
  if (disabled) return false;
  if (scrollY > 0) return false;
  if (dy <= 0) return false;
  // Horizontal-dominant gestures belong to rails/carousels.
  if (Math.abs(dx) > Math.abs(dy)) return false;
  return true;
}
