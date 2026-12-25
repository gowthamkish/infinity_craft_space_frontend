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
