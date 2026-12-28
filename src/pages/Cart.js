import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FiMinus, FiPlus, FiShoppingCart, FiTrash2 } from "react-icons/fi";
import Header from "../components/Header";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import {
  updateCartItemQuantity,
  removeItemCompletely,
  syncCartToBackend,
} from "../features/cartSlice";
import { productPath } from "../utils/productLink";
import { buildCloudinaryUrl } from "../components/OptimizedImage";
import { PLACEHOLDER_SRC, onImgError } from "../utils/imageFallback";
import CouponInput from "../components/CouponInput";
import { couponDiscount, loadAppliedCoupon, saveAppliedCoupon, clearAppliedCoupon } from "../utils/coupon";
import "../styles/ember.css";
import "../styles/checkout.css";

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// Dedicated cart screen. Uses the existing cart slice (guest localStorage
// cart or backend-synced account cart). Subtotal here is display-only:
// shipping, coupons and the final total are priced by the server at
// checkout, exactly as before.
export default function Cart() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.cart.items);
  const subtotal = items.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
  const [appliedCoupon, setAppliedCoupon] = useState(() => loadAppliedCoupon());
  const discount = couponDiscount(appliedCoupon, subtotal);

  const setQuantity = (item, quantity) => {
    dispatch(updateCartItemQuantity({
      productId: item.product._id,
      quantity,
      stringSize: item.selectedStringSize,
    }));
    dispatch(syncCartToBackend());
  };

  const remove = (item) => {
    dispatch(removeItemCompletely({
      productId: item.product._id,
      stringSize: item.selectedStringSize,
    }));
    dispatch(syncCartToBackend());
  };

  return (
    <>
      <SEOHead
        title="Your Cart | Infinity Craft Space"
        description="Review your cart at Infinity Craft Space."
        url={`${SEO_CONFIG.SITE_URL}/cart`}
        noindex
      />
      <Header />
      <main id="main-content" tabIndex={-1} className="m-screen">
        <h1 className="m-screen__title">Cart</h1>
        {items.length === 0 ? (
          <div className="m-empty">
            <FiShoppingCart size={40} aria-hidden="true" />
            <p>Your cart is empty.</p>
            <Link className="m-btn-primary" to="/products">Start shopping</Link>
          </div>
        ) : (
          <>
            <ul className="m-cart-list">
              {items.map((item) => (
                <li
                  key={`${item.product._id}-${item.selectedStringSize ?? ""}-${item.selectedHoopSize ?? ""}`}
                  className="m-cart-item"
                >
                  <Link to={productPath(item.product)} className="m-cart-item__media">
                    <img
                      src={buildCloudinaryUrl(item.product.images?.[0]?.url || item.product.image?.url || item.product.image, 260) || PLACEHOLDER_SRC}
                      alt={item.product.name}
                      width="96"
                      height="96"
                      loading="lazy"
                      decoding="async"
                      onError={onImgError}
                    />
                  </Link>
                  <div className="m-cart-item__body">
                    <Link to={productPath(item.product)} className="m-cart-item__name">
                      {item.product.name}
                    </Link>
                    {item.selectedStringSize != null && (
                      <span className="m-cart-item__meta">Length: {item.selectedStringSize}</span>
                    )}
                    {item.customNote && (
                      <span className="m-cart-item__meta">Note: {item.customNote}</span>
                    )}
                    <span className="m-cart-item__price">{inr(item.totalPrice)}</span>
                    <div className="m-cart-item__controls">
                      <div className="m-qty" role="group" aria-label={`Quantity for ${item.product.name}`}>
                        <button
                          type="button"
                          onClick={() => setQuantity(item, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <FiMinus size={16} aria-hidden="true" />
                        </button>
                        <span aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <FiPlus size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="m-icon-btn"
                        onClick={() => remove(item)}
                        aria-label={`Remove ${item.product.name} from cart`}
                      >
                        <FiTrash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <section className="m-summary" aria-label="Price summary">
              <div className="m-summary__row">
                <span>Subtotal</span>
                <strong>{inr(subtotal)}</strong>
              </div>
              {discount > 0 && (
                <div className="m-summary__row m-summary__row--discount">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <strong>−{inr(discount)}</strong>
                </div>
              )}
              <div className="m-summary__row m-summary__row--total">
                <span>Total</span>
                <strong>{inr(Math.max(0, subtotal - discount))}</strong>
              </div>
              <CouponInput
                cartTotal={subtotal}
                appliedCoupon={appliedCoupon}
                onCouponApplied={(c) => setAppliedCoupon(saveAppliedCoupon(c))}
                onRemoveCoupon={() => { clearAppliedCoupon(); setAppliedCoupon(null); }}
              />
              <p className="m-summary__note">
                Delivery charges are calculated at checkout. Applied coupon carries over.
              </p>
              <Link className="m-btn-primary m-btn-primary--block" to="/checkout" state={{ fromCart: true }}>
                Proceed to checkout
              </Link>
              <Link className="m-summary__continue" to="/products">Continue shopping</Link>
            </section>
          </>
        )}
      </main>
    </>
  );
}
