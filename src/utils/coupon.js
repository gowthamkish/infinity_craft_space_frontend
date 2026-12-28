/**
 * Discount (₹) an applied coupon gives on the current product subtotal.
 * Mirrors backend/utils/coupons.js — the server recalculates it when the order is created, so this is display-only.
 * Recomputed from the coupon rules (not the amount returned at apply time) so it stays right if the cart changes.
 */
export function couponDiscount(coupon, subtotal) {
  if (!coupon) return 0;
  if (coupon.minCartValue && subtotal < coupon.minCartValue) return 0;
  const isPercent = coupon.discountType === "percentage" || coupon.discountType === "percent";
  let d = isPercent ? (subtotal * (coupon.discountValue || 0)) / 100 : coupon.discountValue || 0;
  if (isPercent && coupon.maxDiscount) d = Math.min(d, coupon.maxDiscount);
  return Math.round(Math.max(0, Math.min(d, subtotal)) * 100) / 100;
}

const GUEST_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Payload for POST /api/coupons/validate. Guests include their checkout
 * email (when entered and valid) so per-customer usage limits are judged
 * against the right person; logged-in shoppers send exactly what they
 * always did — the server knows who they are from the session.
 */
export function buildCouponValidatePayload({ code, cartTotal, guestEmail } = {}) {
  const payload = { code: String(code || "").trim().toUpperCase(), cartTotal };
  const email = typeof guestEmail === "string" ? guestEmail.trim().toLowerCase() : "";
  if (email && GUEST_EMAIL_REGEX.test(email)) payload.guestEmail = email;
  return payload;
}

/** Applied-coupon persistence (cart -> checkout). Session-scoped: a coupon
 *  applied on /cart must still price the checkout the shopper proceeds to,
 *  but should not linger across browser sessions. Only the display/pricing
 *  fields are kept; the server re-validates at payment. */
export const APPLIED_COUPON_KEY = "ics_applied_coupon_v1";
const COUPON_FIELDS = ["code", "discountType", "discountValue", "maxDiscount", "minCartValue"];
export function sanitizeAppliedCoupon(coupon) {
  if (!coupon || typeof coupon.code !== "string" || !coupon.code.trim()) return null;
  const out = {};
  for (const f of COUPON_FIELDS) if (coupon[f] !== undefined) out[f] = coupon[f];
  out.code = coupon.code.trim().toUpperCase();
  return out;
}
export function saveAppliedCoupon(coupon, storage = globalThis.sessionStorage) {
  try {
    const clean = sanitizeAppliedCoupon(coupon);
    if (clean) storage?.setItem(APPLIED_COUPON_KEY, JSON.stringify(clean));
    else storage?.removeItem(APPLIED_COUPON_KEY);
    return clean;
  } catch { return sanitizeAppliedCoupon(coupon); }
}
export function loadAppliedCoupon(storage = globalThis.sessionStorage) {
  try {
    const raw = storage?.getItem(APPLIED_COUPON_KEY);
    return raw ? sanitizeAppliedCoupon(JSON.parse(raw)) : null;
  } catch { return null; }
}
export function clearAppliedCoupon(storage = globalThis.sessionStorage) {
  try { storage?.removeItem(APPLIED_COUPON_KEY); } catch { /* noop */ }
}
