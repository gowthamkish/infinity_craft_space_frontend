import { describe, it, expect } from "vitest";
import { couponDiscount } from "../coupon";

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
