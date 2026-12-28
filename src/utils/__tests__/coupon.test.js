import { describe, it, expect } from "vitest";
import { couponDiscount, buildCouponValidatePayload, saveAppliedCoupon, loadAppliedCoupon, clearAppliedCoupon, sanitizeAppliedCoupon } from "../coupon";

describe("couponDiscount", () => {
  it("returns 0 without a coupon", () => {
    expect(couponDiscount(null, 1000)).toBe(0);
  });
  it("applies percentage coupons", () => {
    expect(couponDiscount({ discountType: "percentage", discountValue: 10 }, 1000)).toBe(100);
  });
  it("caps percentage coupons at maxDiscount", () => {
    expect(
      couponDiscount({ discountType: "percent", discountValue: 50, maxDiscount: 200 }, 1000),
    ).toBe(200);
  });
  it("applies fixed coupons but never more than the subtotal", () => {
    expect(couponDiscount({ discountType: "fixed", discountValue: 150 }, 1000)).toBe(150);
    expect(couponDiscount({ discountType: "fixed", discountValue: 1500 }, 1000)).toBe(1000);
  });
  it("returns 0 below minCartValue", () => {
    expect(
      couponDiscount({ discountType: "fixed", discountValue: 100, minCartValue: 500 }, 499),
    ).toBe(0);
  });
});

describe("buildCouponValidatePayload", () => {
  it("includes the guest email (trimmed/lowercased) when entered", () => {
    expect(buildCouponValidatePayload({ code: " save10 ", cartTotal: 999, guestEmail: " Guest@Example.com " })).toEqual({
      code: "SAVE10",
      cartTotal: 999,
      guestEmail: "guest@example.com",
    });
  });

  it("omits guestEmail for logged-in shoppers and invalid/missing emails", () => {
    expect(buildCouponValidatePayload({ code: "SAVE10", cartTotal: 999 })).toEqual({ code: "SAVE10", cartTotal: 999 });
    expect(buildCouponValidatePayload({ code: "SAVE10", cartTotal: 999, guestEmail: null })).not.toHaveProperty("guestEmail");
    expect(buildCouponValidatePayload({ code: "SAVE10", cartTotal: 999, guestEmail: "not-an-email" })).not.toHaveProperty("guestEmail");
    expect(buildCouponValidatePayload({ code: "SAVE10", cartTotal: 999, guestEmail: "  " })).not.toHaveProperty("guestEmail");
  });
});

describe("applied coupon persistence (cart -> checkout)", () => {
  const fakeStorage = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  };
  it("round-trips only pricing fields, code uppercased", () => {
    const s = fakeStorage();
    saveAppliedCoupon({ code: "save10", discountType: "percentage", discountValue: 10, maxDiscount: 200, minCartValue: 499, internal: "x" }, s);
    expect(loadAppliedCoupon(s)).toEqual({ code: "SAVE10", discountType: "percentage", discountValue: 10, maxDiscount: 200, minCartValue: 499 });
    clearAppliedCoupon(s);
    expect(loadAppliedCoupon(s)).toBeNull();
  });
  it("rejects malformed stored coupons instead of pricing with them", () => {
    const s = fakeStorage();
    s.setItem("ics_applied_coupon_v1", "{not json");
    expect(loadAppliedCoupon(s)).toBeNull();
    expect(sanitizeAppliedCoupon({ discountValue: 10 })).toBeNull();
    expect(sanitizeAppliedCoupon(null)).toBeNull();
  });
});
