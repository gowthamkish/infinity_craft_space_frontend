import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { FiHeart, FiShoppingCart, FiX } from "react-icons/fi";
import Header from "../components/Header";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import useWishlist from "../hooks/useWishlist";
import { ToastContext } from "../context/ToastContext";
import { optimisticAddToCart } from "../features/cartSlice";
import { productPath } from "../utils/productLink";
import { buildCloudinaryUrl } from "../components/OptimizedImage";
import { PLACEHOLDER_SRC, onImgError } from "../utils/imageFallback";

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// Dedicated wishlist screen (also still available inside Account).
// Guests see their localStorage wishlist; it merges on sign-in.
export default function Wishlist() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: wishlist, isLoading, isError, isAuthenticated, remove } = useWishlist();
  const toast = useContext(ToastContext);
  const handleRemove = async (product) => {
    try {
      await remove(product._id);
      toast?.addSuccess("Removed from wishlist", "Wishlist");
    } catch {
      toast?.addError("Could not update wishlist. Try again.", "Wishlist");
    }
  };
  const [addingId, setAddingId] = useState(null);

  const needsOptions = (product) =>
    product.isCustomizable ||
    (product.showHoopSizePicker && product.hoopSizes?.length > 0) ||
    (product.showStringSizePicker && product.stringSizes?.length > 0);

  const addToCart = async (product) => {
    if (needsOptions(product)) { navigate(productPath(product)); return; }
    setAddingId(product._id);
    await dispatch(optimisticAddToCart({ product, quantity: 1 }));
    import("../native/native").then((m) => m.hapticTap()).catch(() => {});
    setAddingId(null);
  };

  return (
    <>
      <SEOHead
        title="Your Wishlist | Infinity Craft Space"
        description="Products you have saved at Infinity Craft Space."
        url={`${SEO_CONFIG.SITE_URL}/wishlist`}
        noindex
      />
      <Header />
      <main id="main-content" tabIndex={-1} className="m-screen m-screen--wishlist">
        <h1 className="m-screen__title m-screen__title--compact">
          Wishlist{wishlist.length > 0 && <span className="m-screen__count"> · {wishlist.length} {wishlist.length === 1 ? "item" : "items"}</span>}
        </h1>
        {!isAuthenticated && wishlist.length > 0 && (
          <p className="m-screen__hint">
            Saved on this device. <Link to="/login">Sign in</Link> to keep them in your account.
          </p>
        )}
        {isLoading ? (
          <div className="m-prod-grid" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="m-skel-card" />)}
          </div>
        ) : isError ? (
          <div className="m-empty">
            <p>Your wishlist could not be loaded. Please try again.</p>
            <Link className="m-btn-primary" to="/products">Browse products</Link>
          </div>
        ) : wishlist.length === 0 ? (
          <div className="m-empty">
            <FiHeart size={40} aria-hidden="true" />
            <p>Nothing saved yet. Tap the heart on any product to keep it here.</p>
            <Link className="m-btn-primary" to="/products">Discover products</Link>
          </div>
        ) : (
          <div className="m-prod-grid">
            {wishlist.map((product) => {
              const discountPct = product.compareAtPrice && product.compareAtPrice > product.price
                ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
              const outOfStock = product.trackInventory !== false && product.stock <= 0;
              const options = needsOptions(product);
              return (
              <article key={product._id} className="m-prod-card">
                <div className="m-prod-card__media" style={{ aspectRatio: "4 / 5" }}>
                  <Link to={productPath(product)} aria-label={product.name}>
                    <img
                      src={buildCloudinaryUrl(product.images?.[0]?.url || product.image?.url || product.image, 520) || PLACEHOLDER_SRC}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      onError={onImgError}
                    />
                  </Link>
                  {discountPct > 0 && <span className="m-prod-card__badge">{discountPct}% OFF</span>}
                  <button
                    type="button"
                    className="m-prod-card__remove"
                    onClick={() => handleRemove(product)}
                    aria-label={`Remove ${product.name} from wishlist`}
                  >
                    <FiX size={16} aria-hidden="true" />
                  </button>
                </div>
                <div className="m-prod-card__body">
                  <Link to={productPath(product)} className="m-prod-card__name">{product.name}</Link>
                  <div className="m-prod-card__price-row">
                    <span className="m-prod-card__price">{inr(product.price)}</span>
                    {discountPct > 0 && <span className="m-prod-card__was">{inr(product.compareAtPrice)}</span>}
                  </div>
                  {outOfStock && <span className="m-prod-card__stock">Out of stock</span>}
                  <div className="m-prod-card__actions">
                    <button
                      type="button"
                      className="m-btn-primary m-btn-primary--sm"
                      onClick={() => addToCart(product)}
                      disabled={addingId === product._id || outOfStock}
                    >
                      <FiShoppingCart size={15} aria-hidden="true" />
                      {outOfStock ? "Out of stock" : addingId === product._id ? "Adding…" : options ? "Select options" : "Add to cart"}
                    </button>
                  </div>
                </div>
              </article>
              );
            })}
            ))}
          </div>
        )}
      </main>
    </>
  );
}
