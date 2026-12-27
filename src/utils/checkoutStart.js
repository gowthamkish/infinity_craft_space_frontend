// Where checkout starts. The mobile /cart screen already is the cart
// review (items, quantities, subtotal), so arriving from there skips the
// duplicated checkout "Cart Review" step and lands on Shipping. The
// review step stays one Back tap away (coupon entry lives there), and
// carts with handcrafted/custom items always start at review so the
// dispatch-timeline notice flow is unchanged. Pricing, payment and guest
// rules are untouched — this only picks the initial step.
export function initialCheckoutStep({ fromCart = false, isMobile = false, hasCustomItems = false, itemCount = 0 } = {}) {
  if (fromCart && isMobile && !hasCustomItems && itemCount > 0) return 2;
  return 1;
}
