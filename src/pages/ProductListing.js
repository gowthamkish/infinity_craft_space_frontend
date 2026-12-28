import React, {
  useState, useMemo, useCallback, lazy, Suspense, useEffect, useRef,
} from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { addToCart, removeFromCart } from "../features/cartSlice";
import { useProductFeedInfiniteQuery } from "../services/productsApi";
import { useGetPublicCategoriesQuery } from "../services/categoriesApi";
import {
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
} from "../services/accountApi";
import { errMsg } from "../app/baseApi";
import { onImgError, PLACEHOLDER_SRC } from "../utils/imageFallback";
import { buildCloudinaryUrl } from "../components/OptimizedImage";
import "./categoryCircles.css";
import {
  Box, Typography, TextField, InputAdornment, IconButton, Button,
  Chip, Skeleton, CircularProgress, Alert, Stack, Popover, Tooltip,
} from "@mui/material";
import { DotsLoader } from "../components/Loader";
import {
  FiGrid, FiShoppingCart, FiX, FiHeart, FiMinus, FiPlus,
  FiSearch, FiPackage, FiCheck, FiAlertCircle, FiEye, FiStar,
  FiChevronDown, FiArrowUp, FiArrowDown, FiType, FiTag,
} from "react-icons/fi";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import { trackAddToCart, trackRemoveFromCart } from "../utils/analytics";
import { buildProductFeedParams } from "../utils/productFeedParams";
import { productPath } from "../utils/productLink";
import { useProductPrefetch, preloadImageCarouselModal } from "../utils/prefetch";
import { categoryPath, resolveCategorySlug } from "../utils/categorySlug";
import PullToRefreshIndicator from "../components/PullToRefreshIndicator";
import { usePullToRefresh } from "../hooks/usePullToRefresh";

const Header             = lazy(() => import("../components/Header"));
const ImageCarouselModal = lazy(() => import("../components/ImageCarouselModal"));

const SORT_OPTIONS = [
  { value: "",               label: "Relevance" },
  { value: "price-low-high", label: "Price: Low → High", icon: FiArrowUp },
  { value: "price-high-low", label: "Price: High → Low", icon: FiArrowDown },
  { value: "name-asc",       label: "Name: A → Z",       icon: FiType },
  { value: "name-desc",      label: "Name: Z → A",       icon: FiType },
];

const PAGE_SIZE = 16;
const ROSE = "#c2432b";

function UtilCircle({ icon: Icon, label, active, onClick, ariaLabel, danger, expanded }) {
  return (
    <button type="button" className={`cc-item ${active ? "is-active" : ""} ${danger ? "is-danger" : ""}`} aria-label={ariaLabel || label} aria-pressed={active} aria-expanded={expanded} onClick={onClick}>
      <span className="cc-circle cc-circle--util"><Icon size={20} aria-hidden="true" /><i className="cc-check" aria-hidden="true">✓</i></span>
      <span className="cc-label">{label}</span>
    </button>
  );
}

/* ── Circular category filters ─────────────────────────────────────────────
   Square 1:1 crop → round, label underneath, ring + check badge when active,
   horizontal scroll-snap row (never wraps). Categories have no image of their own,
   so each circle shows the first product image found in that category. */
function CategoryCircles({ categories, products, selectedSet, expandedId, onSelect, onClear, lead, trail }) {
  const imageByName = useMemo(() => {
    const m = new Map();
    for (const p of products) {
      const url = p.images?.[0]?.url || p.image?.url || p.image;
      if (!url) continue;
      for (const k of [p.category, p.subCategory]) {
        const key = k?.toLowerCase();
        if (key && !m.has(key)) m.set(key, url);
      }
    }
    return m;
  }, [products]);

  const anySelected = selectedSet.size > 0;
  return (
    <div className="cc-row" role="group" aria-label="Filters">
      {lead}
      <button type="button" className={`cc-item ${!anySelected ? "is-active" : ""}`} aria-pressed={!anySelected} onClick={onClear}>
        <span className="cc-circle cc-circle--all"><span aria-hidden="true">✦</span><i className="cc-check" aria-hidden="true">✓</i></span>
        <span className="cc-label">All</span>
      </button>
      {categories.map((cat) => {
        const names = [cat.name, ...(cat.subcategories?.filter((s) => s.isActive !== false).map((s) => s.name) || [])];
        const count = names.filter((n) => selectedSet.has(n)).length;
        const raw = names.map((n) => imageByName.get(n.toLowerCase())).find(Boolean);
        const src = raw ? buildCloudinaryUrl(raw, 160) || raw : PLACEHOLDER_SRC;
        return (
          <button key={cat._id} type="button" className={`cc-item ${count ? "is-active" : ""}`} aria-pressed={count > 0} aria-expanded={expandedId === cat._id} onClick={() => onSelect(cat)}>
            <span className="cc-circle">
              <img src={src} alt={cat.name} loading="lazy" decoding="async" width="80" height="80" onError={onImgError} />
              <i className="cc-check" aria-hidden="true">✓</i>
              {count > 1 && <b className="cc-count">{count}</b>}
            </span>
            <span className="cc-label">{cat.name}</span>
          </button>
        );
      })}
      {trail}
    </div>
  );
}

/* ── Skeleton Card ───────────────────────────────────────────────────── */
const SkeletonCard = () => (
  <Box sx={{ borderRadius: 3, overflow: "hidden", border: "1px solid #e7e5e4", bgcolor: "#fff" }}>
    <Skeleton variant="rectangular" width="100%" style={{ aspectRatio: "1/1" }} />
    <Box sx={{ p: { xs: 1.75, sm: 1.75 } }}>
      <Skeleton width="35%" height={14} sx={{ mb: 0.75 }} />
      <Skeleton width="85%" height={18} sx={{ mb: 0.5 }} />
      <Skeleton width="60%" height={18} sx={{ mb: 1.25 }} />
      <Skeleton width="45%" height={22} sx={{ mb: 1.25 }} />
      <Skeleton width="100%" sx={{ borderRadius: 2, height: { xs: 44, sm: 34 } }} />
    </Box>
  </Box>
);

/* ── Quick-view loading overlay ──────────────────────────────────────────
   ImageCarouselModal is lazy; with a null Suspense fallback a quick-view
   tap appeared to do nothing until its chunk arrived. Show an immediate,
   dismissible loading state instead. */
const QuickViewLoading = ({ onClose }) => (
  <Box
    role="dialog"
    aria-modal="true"
    aria-label="Loading product images"
    aria-busy="true"
    sx={{
      position: "fixed", inset: 0, zIndex: 1300,
      bgcolor: "rgba(0,0,0,0.55)",
      display: "flex", alignItems: "center", justifyContent: "center",
      p: 2,
    }}
    onClick={onClose}
  >
    <Box
      sx={{
        position: "relative", bgcolor: "#fff", borderRadius: 3,
        px: 4, py: 3.5, display: "flex", flexDirection: "column",
        alignItems: "center", gap: 1.5, minWidth: 200,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <IconButton
        size="small"
        onClick={onClose}
        aria-label="Close quick view"
        sx={{ position: "absolute", top: 4, right: 4, width: 40, height: 40, color: "#57534e" }}
      >
        <FiX size={18} />
      </IconButton>
      <CircularProgress size={28} sx={{ color: ROSE }} />
      <Typography sx={{ fontSize: "0.875rem", fontWeight: 600, color: "#1c1917" }}>
        Loading images…
      </Typography>
    </Box>
  </Box>
);

/* ── Product Card ────────────────────────────────────────────────────── */
const ProductCard = React.memo(({
  product, quantityInCart, onAddToCart, onRemoveFromCart,
  onImageClick, onShowToast, isWishlisted, priority = false,
}) => {
  const navigate = useNavigate();
  const isAuthenticated = useSelector((s) => !!s.auth.user);
  // Warm the PDP chunk + product detail fetch on hover/pointerdown/focus so
  // "View details" navigates to an already-loading (or loaded) page.
  const prefetchHandlers = useProductPrefetch(product._id);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  // Optimistic: the heart flips instantly via the shared wishlist cache; rolled back on failure.
  const [addToWishlist] = useAddToWishlistMutation();
  const [removeFromWishlist] = useRemoveFromWishlistMutation();

  const isOutOfStock = product.trackInventory !== false && product.stock <= 0;
  const isLowStock   = product.trackInventory !== false && product.stock > 0 && product.stock <= (product.lowStockThreshold || 5);
  const discountPct  = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;

  // Products that need the detail page to make a selection before buying
  const requiresOptionSelection =
    (product.showHoopSizePicker && product.hoopSizes?.length > 0) ||
    (product.showStringSizePicker && product.stringSizes?.length > 0) ||
    (product.showColorPickerToUsers && (product.colors || []).some((c) => c.visibleToUsers)) ||
    product.isCustomizable;
  // In-cart (non-variant) cards show a quantity stepper instead of
  // Add + trash: the trash button squeezed "Add to Cart" onto two lines.
  const showStepper = quantityInCart > 0 && !requiresOptionSelection && !isOutOfStock;
  const atStockCap = product.trackInventory !== false && product.stock > 0 && quantityInCart >= product.stock;
  const rawImageUrl  = product.images?.[0]?.url || product.image?.url || product.image || null;
  const imgCount     = product.images?.length || 0;
  // Native loading="lazy" handles deferral; gating `src` behind an IntersectionObserver
  // hid the LCP image from the browser until after hydration. Serve a resized,
  // auto-format Cloudinary rendition with a srcset instead of the full-size original.
  const imgRef = useRef(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imageUrl = buildCloudinaryUrl(rawImageUrl, 450);
  const imageSrcSet = rawImageUrl && imageUrl !== rawImageUrl
    ? [300, 450, 600].map((w) => `${buildCloudinaryUrl(rawImageUrl, w)} ${w}w`).join(", ")
    : undefined;
  useEffect(() => {
    // Cached images can finish before React attaches onLoad
    if (imgRef.current?.complete) setImgLoaded(true);
  }, []);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    setWishlistLoading(true);
    try {
      if (isWishlisted) {
        await removeFromWishlist(product._id).unwrap();
        onShowToast("Removed from wishlist", "success");
      } else {
        await addToWishlist({ product }).unwrap();
        onShowToast("Added to wishlist ♡", "success");
      }
    } catch { onShowToast("Wishlist action failed", "error"); }
    finally { setWishlistLoading(false); }
  };

  const handleCart = async (fn) => {
    if (requiresOptionSelection) {
      navigate(productPath(product));
      return;
    }
    setCartLoading(true);
    try { await Promise.resolve(fn(product)); } catch { /* ignore */ }
    finally { setCartLoading(false); }
  };

  return (
    <Box
      {...prefetchHandlers}
      sx={{
        borderRadius: 3,
        overflow: "hidden",
        border: "1px solid #e7e5e4",
        bgcolor: "#fff",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        transition: "box-shadow 0.22s ease, transform 0.22s ease",
        "&:hover": {
          boxShadow: "0 12px 32px rgba(210, 78, 51,0.12)",
          transform: "translateY(-3px)",
          "& .card-img": { transform: "scale(1.05)" },
          "& .card-overlay": { opacity: 1 },
        },
      }}
    >
      {/* ── Image ── */}
      <Box style={{ aspectRatio: "1/1" }} sx={{ position: "relative", overflow: "hidden", cursor: "pointer", flexShrink: 0, bgcolor: "#f1ece3" /* placeholder while image loads */ }}>
        {rawImageUrl ? (
          <Box
            component="img"
            ref={imgRef}
            src={imageUrl}
            alt={product.name}
            srcSet={imageSrcSet}
            sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, (max-width: 1200px) 25vw, 20vw"
            width="450"
            height="450"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onLoad={() => setImgLoaded(true)}
            onError={(e) => { onImgError(e); setImgLoaded(true); }}
            className="card-img"
            sx={{
              position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block",
              opacity: imgLoaded || priority ? 1 : 0, transition: "opacity 0.3s, transform 0.4s ease",
            }}
          />
        ) : (
          <Box component="img" src={PLACEHOLDER_SRC} alt={product.name} loading="lazy"
            sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        )}

        {/* Hover overlay */}
        <Box
          className="card-overlay"
          onPointerDown={preloadImageCarouselModal}
          onMouseEnter={preloadImageCarouselModal}
          onClick={() => onImageClick?.(product)}
          sx={{
            position: "absolute", inset: 0, bgcolor: "rgba(0,0,0,0.36)",
            display: "flex", alignItems: "center", justifyContent: "center",
            opacity: 0, transition: "opacity 0.22s", cursor: "pointer",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, bgcolor: "rgba(255,255,255,0.92)", px: { xs: 2, sm: 1.5 }, py: { xs: 0, sm: 0.625 }, minHeight: { xs: 40, sm: "auto" }, borderRadius: "20px", fontSize: "0.8125rem", fontWeight: 700, color: "#1c1917" }}>
            <FiEye size={14} /> Quick view
          </Box>
        </Box>

        {/* Wishlist button — top right */}
        <Tooltip title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"} arrow>
          <IconButton
            size="small"
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            onClick={handleToggleWishlist}
            disabled={wishlistLoading}
            sx={{
              position: "absolute", top: 8, right: 8,
              width: 40, height: 40, /* tap target */
              bgcolor: "rgba(255,255,255,0.92)",
              backdropFilter: "blur(4px)",
              border: `1.5px solid ${isWishlisted ? "#e11d48" : "transparent"}`,
              color: isWishlisted ? "#e11d48" : "#57534e",
              transition: "all 0.18s",
              "&:hover": { bgcolor: "#fff", color: "#e11d48", borderColor: "#e11d48", transform: "scale(1.1)" },
            }}
          >
            {wishlistLoading
              ? <CircularProgress size={13} color="inherit" />
              : <FiHeart size={16} fill={isWishlisted ? "currentColor" : "none"} />}
          </IconButton>
        </Tooltip>

        {/* Status / discount badges — top left */}
        <Stack spacing={0.5} sx={{ position: "absolute", top: 8, left: 8, zIndex: 2, maxWidth: "calc(100% - 64px)", alignItems: "flex-start" }}>
          {discountPct > 0 && (
            <Box sx={{ display: "inline-flex", alignItems: "center", bgcolor: "#dc2626", color: "#fff", fontSize: { xs: "0.75rem", sm: "0.68rem" }, fontWeight: 700, px: 1, py: 0.3, borderRadius: "6px", lineHeight: 1.3, overflowWrap: "break-word", letterSpacing: "0.03em" }}>
              {discountPct}% OFF
            </Box>
          )}
          {isOutOfStock && (
            <Box sx={{ display: "inline-flex", alignItems: "center", bgcolor: "#dc2626", color: "#fff", fontSize: { xs: "0.75rem", sm: "0.68rem" }, fontWeight: 700, px: 1, py: 0.3, borderRadius: "6px", lineHeight: 1.3, overflowWrap: "break-word" }}>
              Out of Stock
            </Box>
          )}
          {!isOutOfStock && isLowStock && (
            <Box sx={{ display: "inline-flex", alignItems: "center", bgcolor: "#f59e0b", color: "#fff", fontSize: { xs: "0.75rem", sm: "0.68rem" }, fontWeight: 700, px: 1, py: 0.3, borderRadius: "6px", lineHeight: 1.3, overflowWrap: "break-word" }}>
              Only {product.stock} left
            </Box>
          )}
          {!isOutOfStock && product.isCustomizable && (
            <Box sx={{ display: "inline-flex", alignItems: "center", bgcolor: ROSE, color: "#fff", fontSize: { xs: "0.75rem", sm: "0.68rem" }, fontWeight: 700, px: 1, py: 0.3, borderRadius: "6px", lineHeight: 1.3, overflowWrap: "break-word" }}>
              ✦ Custom
            </Box>
          )}
        </Stack>

        {/* Photo count */}
        {imgCount > 1 && (
          <Box sx={{ position: "absolute", bottom: 8, right: 8, bgcolor: "rgba(0,0,0,0.55)", color: "#fff", fontSize: { xs: "0.75rem", sm: "0.68rem" }, fontWeight: 600, px: 0.9, py: 0.25, borderRadius: "6px", backdropFilter: "blur(2px)" }}>
            +{imgCount - 1}
          </Box>
        )}
      </Box>

      {/* ── Body ── */}
      <Box sx={{ p: { xs: 1.75, sm: 1.75 }, display: "flex", minWidth: 0, flexDirection: "column", flexGrow: 1 }}>
        {/* Category */}
        {product.category && (
          <Typography sx={{ fontSize: { xs: "0.75rem", sm: "0.68rem" }, fontWeight: 700, color: ROSE, textTransform: "uppercase", letterSpacing: "0.06em", mb: 0.4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {product.category}
          </Typography>
        )}

        {/* Name */}
        <Typography
          variant="body2"
          component={Link}
          to={productPath(product)}
          sx={{ fontWeight: 600, textDecoration: "none", display: "-webkit-box", fontSize: { xs: "0.875rem", sm: "0.875rem" },
            lineHeight: { xs: 1.35, sm: 1.4 }, minHeight: { xs: "2.7em", sm: "auto" }, overflowWrap: "anywhere", color: "#1c1917",
            WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
            "&:hover": { color: ROSE },
            transition: "color 0.15s",
          }}
          title={product.name}
        >
          {product.name}
        </Typography>

        {/* Rating */}
        {product.averageRating > 0 && (
          <Stack direction="row" spacing={0.4} sx={{ alignItems: "center", mt: 0.6 }}>
            <Box sx={{ display: "flex", color: "#f59e0b" }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} style={{ fontSize: "0.78rem" }}>
                  {i < Math.round(product.averageRating) ? "★" : "☆"}
                </span>
              ))}
            </Box>
            <Typography variant="caption" sx={{ color: "text.secondary", fontSize: { xs: "0.75rem", sm: "0.72rem" } }}>
              {product.averageRating.toFixed(1)}
              {product.ratingCount > 0 && ` (${product.ratingCount})`}
            </Typography>
          </Stack>
        )}

        {/* Color swatches */}
        {product.showColorPickerToUsers && (() => {
          const visibleColors = (product.colors || []).filter((c) => c.visibleToUsers);
          if (!visibleColors.length) return null;
          const shown = visibleColors.slice(0, 7);
          const overflow = visibleColors.length - 7;
          return (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mt: 0.75 }}>
              {shown.map((c, i) => (
                <Tooltip key={c._id || c.id || i} title={c.name} arrow>
                  <Box sx={{
                    width: 14, height: 14, borderRadius: "50%", bgcolor: c.hex, flexShrink: 0,
                    border: "1.5px solid rgba(0,0,0,0.14)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                  }} />
                </Tooltip>
              ))}
              {overflow > 0 && (
                <Typography sx={{ fontSize: { xs: "0.75rem", sm: "0.65rem" }, color: "#94a3b8", fontWeight: 700, lineHeight: 1 }}>
                  +{overflow}
                </Typography>
              )}
            </Stack>
          );
        })()}

        {/* Price row */}
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", mt: "auto", pt: 1.25 }}>
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75, flexWrap: "wrap", minWidth: 0 }}>
            <Typography component="div" sx={{ fontSize: { xs: "1rem", sm: "1.05rem" }, overflowWrap: "anywhere", fontWeight: 800, color: "#1c1917", lineHeight: 1.4 }}>
              ₹{product.price?.toLocaleString()}
            </Typography>
            {discountPct > 0 && (
              <Typography component="span" sx={{ fontSize: { xs: "0.75rem", sm: "0.8rem" }, fontWeight: 500, color: "#94a3b8", textDecoration: "line-through", lineHeight: 1.4 }}>
                ₹{product.compareAtPrice?.toLocaleString()}
              </Typography>
            )}
          </Box>
          {quantityInCart > 0 && !showStepper && (
            <Stack direction="row" spacing={0.4}
              sx={{ alignItems: "center", bgcolor: "rgba(16,185,129,0.1)", border: "1px solid #86efac", borderRadius: "6px", px: 0.75, py: 0.375, flexShrink: 0 }}>
              <FiShoppingCart size={11} color="#15803d" style={{ display: "block" }} />
              <Typography component="span" sx={{ fontSize: { xs: "0.75rem", sm: "0.72rem" }, fontWeight: 700, color: "#15803d", lineHeight: 1 }}>
                {quantityInCart}
              </Typography>
            </Stack>
          )}
        </Stack>

        {/* CTA: Add / Select Options, or a quantity stepper once in cart.
            Fixed height + nowrap so neighbouring cards stay aligned and
            the label never wraps in the 2-column mobile grid. */}
        <Box sx={{ mt: 1.25 }}>
          {isOutOfStock ? (
            <Button variant="outlined" disabled fullWidth size="small"
              sx={{ borderRadius: "8px", textTransform: "none", fontSize: { xs: "0.8125rem", sm: "0.8rem" }, fontWeight: 600, height: { xs: 44, sm: 40 }, lineHeight: 1, whiteSpace: "nowrap", px: 0.5 }}>
              Out of Stock
            </Button>
          ) : showStepper ? (
            <Box
              role="group"
              aria-label={`Quantity of ${product.name} in cart`}
              sx={{
                display: "flex", alignItems: "stretch", width: "100%",
                height: { xs: 44, sm: 40 }, borderRadius: "8px",
                border: `1.5px solid ${ROSE}`, overflow: "hidden", bgcolor: "#fff",
              }}
            >
              <IconButton
                aria-label={quantityInCart <= 1 ? `Remove ${product.name} from cart` : `Decrease quantity of ${product.name}`}
                onClick={() => handleCart(onRemoveFromCart)}
                disabled={cartLoading}
                sx={{ width: 44, flexShrink: 0, borderRadius: 0, color: ROSE, "&:hover": { bgcolor: "rgba(194,67,43,0.08)" } }}
              >
                <FiMinus size={16} />
              </IconButton>
              <Typography
                component="span" aria-live="polite" aria-label={`${quantityInCart} in cart`}
                sx={{ flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.9375rem", color: "#1c1917", lineHeight: 1 }}
              >
                {cartLoading ? <CircularProgress size={14} sx={{ color: ROSE }} /> : quantityInCart}
              </Typography>
              <IconButton
                aria-label={`Increase quantity of ${product.name}`}
                onClick={() => handleCart(onAddToCart)}
                disabled={cartLoading || atStockCap}
                sx={{ width: 44, flexShrink: 0, borderRadius: 0, color: ROSE, "&:hover": { bgcolor: "rgba(194,67,43,0.08)" }, "&.Mui-disabled": { color: "#d6d3d1" } }}
              >
                <FiPlus size={16} />
              </IconButton>
            </Box>
          ) : (
            <Button
              variant="contained"
              size="small"
              fullWidth
              onClick={() => handleCart(onAddToCart)}
              disabled={cartLoading}
              startIcon={cartLoading ? null : requiresOptionSelection ? <FiEye size={14} /> : <FiShoppingCart size={14} />}
              sx={{
                borderRadius: "8px", textTransform: "none", fontSize: { xs: "0.8125rem", sm: "0.8rem" }, fontWeight: 700, height: { xs: 44, sm: 40 }, lineHeight: 1, whiteSpace: "nowrap", px: 0.5,
                "& .MuiButton-startIcon": { marginRight: "6px", marginLeft: 0 },
                background: `linear-gradient(135deg, ${ROSE} 0%, #b8412a 100%)`,
                boxShadow: "0 3px 10px rgba(210, 78, 51,0.25)",
                "&:hover": { background: "linear-gradient(135deg, #b8412a 0%, #a63c27 100%)" },
              }}
            >
              {cartLoading ? <CircularProgress size={14} color="inherit" /> : requiresOptionSelection ? "Select Options" : "Add to Cart"}
            </Button>
          )}
        </Box>

        {/* View details link */}
        <Typography
          component={Link}
          to={productPath(product)}
          aria-label={`View details for ${product.name}`}
          sx={{ mt: 0.5, textDecoration: "none", fontSize: { xs: "0.8125rem", sm: "0.75rem" }, fontWeight: 600, color: "#94a3b8", cursor: "pointer", textAlign: "center", minHeight: { xs: 40, sm: "auto" }, display: "flex", alignItems: "center", justifyContent: "center", "&:hover": { color: ROSE } }}
        >
          View details →
        </Typography>
      </Box>
    </Box>
  );
});

/* ══════════════════════════════════════════════════════════════════════
   PAGE
   ══════════════════════════════════════════════════════════════════════ */
const ProductListing = () => {
  const dispatch   = useDispatch();
  const navigate   = useNavigate();

  // Deep links (?q=Diwali, ?category=Jewellery, ?customizable=true) pre-apply filters — used by the
  // home page's category / occasion cards and festival banner.
  const [searchParams] = useSearchParams();
  const filtersFromUrl = useCallback(
    () => ({
      categories: searchParams.get("category") ? [searchParams.get("category")] : [],
      priceRange: null,
      searchTerm: searchParams.get("q") || searchParams.get("search") || "",
      sortBy: "",
      customizable: searchParams.get("customizable") === "true",
    }),
    [searchParams],
  );
  const [filters, setFilters] = useState(filtersFromUrl);
  const [searchInput, setSearchInput] = useState(() => filtersFromUrl().searchTerm);
  const searchInputRef = useRef(null);
  // Header search icon links here with ?focus=search — only then raise the keyboard.
  const focusSearch = searchParams.get("focus") === "search";
  useEffect(() => {
    if (focusSearch) searchInputRef.current?.focus({ preventScroll: true });
  }, [focusSearch]);
  const urlKey = searchParams.toString();
  const lastUrlKey = useRef(urlKey);
  useEffect(() => {
    if (lastUrlKey.current === urlKey) return; // first render already used the URL
    lastUrlKey.current = urlKey;
    const next = filtersFromUrl();
    setFilters(next);
    setSearchInput(next.searchTerm);
  }, [urlKey, filtersFromUrl]);

  // Debounce typing so each keystroke doesn't fire a server search.
  useEffect(() => {
    if (searchInput === filters.searchTerm) return;
    const t = setTimeout(() => {
      setFilters((prev) => (prev.searchTerm === searchInput ? prev : { ...prev, searchTerm: searchInput }));
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput, filters.searchTerm]);

  const { data: publicCategories = [], isLoading: categoriesLoading, refetch: refetchCategories } = useGetPublicCategoriesQuery();
  const activeCategories = useMemo(() => publicCategories.filter((c) => c.isActive !== false), [publicCategories]);

  // Category landing route /category/:slug — same listing, category preset
  // from the slug once the category tree loads. Applied once per slug so
  // tapping another category circle afterwards behaves like the listing.
  const { slug: categorySlugParam } = useParams();
  const resolvedCategory = useMemo(
    () => (categorySlugParam ? resolveCategorySlug(categorySlugParam, activeCategories) : null),
    [categorySlugParam, activeCategories],
  );
  const appliedSlugRef = useRef(null);
  useEffect(() => {
    if (!categorySlugParam || !resolvedCategory) return;
    if (appliedSlugRef.current === categorySlugParam) return;
    appliedSlugRef.current = categorySlugParam;
    setFilters((prev) =>
      prev.categories[0] === resolvedCategory.name
        ? prev
        : { ...prev, categories: [resolvedCategory.name] },
    );
  }, [categorySlugParam, resolvedCategory]);
  const unknownCategorySlug = Boolean(categorySlugParam && !categoriesLoading && !resolvedCategory);

  // Server-side search/filter/sort: the backend filters the whole catalogue,
  // not just the pages already scrolled into view.
  const feedParams = useMemo(
    () => buildProductFeedParams({ filters, categories: activeCategories, limit: PAGE_SIZE }),
    [filters, activeCategories],
  );
  const {
    data: productPages,
    isLoading,
    isFetching,
    error: productsError,
    fetchNextPage,
    hasNextPage: hasMore,
    isFetchingNextPage: loadingMore,
    refetch: refetchFeed,
  } = useProductFeedInfiniteQuery(feedParams, {
    skip: Boolean(categorySlugParam && categoriesLoading && !resolvedCategory),
  });
  const loading = isLoading || (isFetching && !productPages);
  const products = useMemo(() => productPages?.pages.flatMap((p) => p.products) ?? [], [productPages]);
  const totalProducts = productPages?.pages[0]?.total;
  const error = productsError ? errMsg(productsError, "Failed to fetch products") : null;
  const sentinelRef = useRef(null);

  // Keep category-circle images from the unfiltered feed: once a filter is
  // applied the feed only contains that category's products.
  const circleProductsRef = useRef([]);
  const hasActiveFilters = Boolean(
    filters.categories.length || filters.priceRange || filters.searchTerm || filters.customizable,
  );
  useEffect(() => {
    if (!hasActiveFilters && products.length) circleProductsRef.current = products;
  }, [hasActiveFilters, products]);
  const circleProducts = circleProductsRef.current.length ? circleProductsRef.current : products;

  // Popovers for horizontal filter strip
  const [priceAnchor,   setPriceAnchor]  = useState(null);
  const [sortOpen, setSortOpen] = useState(false); // sort chips row under the circles
  const [expandedCatId, setExpandedCatId] = useState(null); // category whose subcategory pills are showing
  const [priceMin,      setPriceMin]     = useState("");
  const [priceMax,      setPriceMax]     = useState("");
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg]   = useState("");
  const [toastType, setToastType] = useState("success");

  const ptr = usePullToRefresh(
    async () => { await Promise.allSettled([refetchFeed(), refetchCategories()]); },
    { disabled: Boolean(priceAnchor || sortOpen || showImageModal) },
  );

  const cartItems       = useSelector((s) => s.cart.items);
  const isAuthenticated = useSelector((s) => !!s.auth.user);

  const totalCartItems = useMemo(() => cartItems.reduce((s, i) => s + i.quantity, 0), [cartItems]);
  const cartItemsMap   = useMemo(() => { const m = new Map(); cartItems.forEach((i) => m.set(i.product._id, i.quantity)); return m; }, [cartItems]);
  const getQty = useCallback((id) => cartItemsMap.get(id) || 0, [cartItemsMap]);

  // One shared wishlist query for every card (previously one fetch per page visit)
  const { data: wishlist } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const wishlistIds = useMemo(() => new Set((wishlist || []).map((p) => (typeof p === "object" ? p._id : p))), [wishlist]);

  useEffect(() => {
    const pr = filters.priceRange;
    setPriceMin(pr ? String(pr.min || "") : "");
    setPriceMax(pr && pr.max !== Infinity ? String(pr.max) : "");
  }, [filters.priceRange]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const ob = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !loadingMore && hasMore) fetchNextPage();
    }, { rootMargin: "300px" });
    ob.observe(sentinel);
    return () => ob.disconnect();
  }, [loadingMore, hasMore, fetchNextPage]);

  // Server already searched/filtered/sorted; render pages as returned.
  const filteredProducts = products;

  const handleFiltersChange = useCallback((f) => setFilters(f), []);
  const handleClearFilters  = useCallback(() => { setSearchInput(""); setFilters({ categories: [], priceRange: null, searchTerm: "", sortBy: "", customizable: false }); }, []);
  const handleAddToCart     = useCallback((p) => { dispatch(addToCart({ product: p, quantity: 1 })); trackAddToCart(p, 1); }, [dispatch]);
  const handleRemoveFromCart = useCallback((p) => { dispatch(removeFromCart({ product: p })); trackRemoveFromCart(p, 1); }, [dispatch]);
  // Guests check out too — no login redirect.
  const handleCheckout = useCallback(() => navigate("/checkout"), [navigate]);
  const handleImageClick = useCallback((p) => { setSelectedProduct(p); setShowImageModal(true); }, []);
  const handleShowToast  = useCallback((msg, type = "success") => { setToastMsg(msg); setToastType(type); setShowToast(true); setTimeout(() => setShowToast(false), 3000); }, []);

  // O(1) membership for the category pills (checked for every category + subcategory)
  const selectedCategorySet = useMemo(() => new Set(filters.categories), [filters.categories]);

  const expandedCat = useMemo(() => activeCategories.find((c) => c._id === expandedCatId) || null, [activeCategories, expandedCatId]);
  const expandedSubs = useMemo(() => expandedCat?.subcategories?.filter((s) => s.isActive !== false) || [], [expandedCat]);
  const namesOf = (cat) => [cat.name, ...(cat.subcategories?.map((s) => s.name) || [])];

  // Single-select: the backend filters by one category / one subcategory,
  // so selecting a category replaces any previous selection.
  // Tap a circle: no subcategories → plain toggle. With subcategories → select the whole category and
  // reveal its pills; tapping the open circle again collapses it and clears that category.
  const handleCircleSelect = (cat) => {
    const own = new Set(namesOf(cat));
    const hasSubs = cat.subcategories?.some((s) => s.isActive !== false);
    const selected = filters.categories.some((n) => own.has(n));
    if (!hasSubs) { setExpandedCatId(null); handleFiltersChange({ ...filters, categories: selected ? [] : [cat.name] }); return; }
    if (expandedCatId === cat._id) { setExpandedCatId(null); handleFiltersChange({ ...filters, categories: [] }); return; }
    setSortOpen(false);
    setExpandedCatId(cat._id);
    handleFiltersChange({ ...filters, categories: [cat.name] });
  };

  // Pill tap: null = "All <category>"; otherwise select that one subcategory
  // (tapping it again returns to the whole category).
  const setSubSelection = (cat, subName) => {
    if (subName == null || filters.categories[0] === subName) {
      handleFiltersChange({ ...filters, categories: [cat.name] });
    } else {
      handleFiltersChange({ ...filters, categories: [subName] });
    }
  };

  const activeFilterCount = [filters.categories.length > 0, !!filters.priceRange, !!filters.sortBy, !!filters.customizable].filter(Boolean).length;

  const activeCategory = filters.categories?.[0] || null;
  const seoTitle = filters.searchTerm
    ? `${filters.searchTerm} — Handmade Gifts | ${SEO_CONFIG.SITE_NAME}`
    : activeCategory
    ? `${activeCategory} — Handmade & Customisable | ${SEO_CONFIG.SITE_NAME}`
    : `Shop Handmade & Customisable Gifts | ${SEO_CONFIG.SITE_NAME}`;

  const seoDescription = filters.searchTerm
    ? `Shop handmade ${filters.searchTerm} at Infinity Craft Space — customisable crafts and gifts delivered across India.`
    : activeCategory
    ? `Explore our handmade ${activeCategory} collection at Infinity Craft Space — customisable crafts and gifts delivered across India.`
    : "Browse handmade & customisable crafts at Infinity Craft Space — hair accessories, embroidery hoops, keychains, potli bags & gifts, delivered across India.";

  // A single-category view is a real landing page (see canonical below).
  // Search/sort/price/customisable filter states are
  // near-duplicates of the listing, so noindex them (follow, so product
  // links still pass crawl signals) and canonicalise to the clean listing.
  const hasFilterParams = Boolean(
    filters.searchTerm || filters.sortBy || filters.priceRange || filters.customizable,
  );
  // Single-category views canonicalise to the /category/:slug landing
  // route — including legacy /products?category=X links, which keep
  // working but point search engines at the clean URL.
  const listingCanonical =
    activeCategory && filters.categories.length === 1 && !hasFilterParams
      ? `${SEO_CONFIG.SITE_URL}${categoryPath(activeCategory)}`
      : `${SEO_CONFIG.SITE_URL}/products`;
  const pageHeading = filters.searchTerm
    ? `Results for “${filters.searchTerm}”`
    : activeCategory
    ? activeCategory
    : filters.customizable
    ? "Customisable products"
    : "Products";

  const ogImage = filteredProducts[0]?.images?.[0]?.url
    || filteredProducts[0]?.image?.url
    || null;

  const collectionStructuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: seoTitle,
    description: seoDescription,
    url: listingCanonical,
    provider: { "@type": "Organization", name: "Infinity Craft Space", url: SEO_CONFIG.SITE_URL },
    ...(filteredProducts.length > 0 && {
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: totalProducts ?? filteredProducts.length,
        itemListElement: filteredProducts.slice(0, 10).map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${SEO_CONFIG.SITE_URL}${productPath(p)}`,
          name: p.name,
        })),
      },
    }),
  };

  return (
    <>
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        url={listingCanonical}
        canonical={listingCanonical}
        image={ogImage}
        type="website"
        noindex={hasFilterParams || unknownCategorySlug}
        structuredData={collectionStructuredData}
      />
      <Suspense fallback={<Box sx={{ height: 70 }} />}><Header /></Suspense>
      <PullToRefreshIndicator offset={ptr.offset} refreshing={ptr.refreshing} progress={ptr.progress} />
      <Box component="main" id="main-content" tabIndex={-1} sx={{ minHeight: "100vh", "@supports (height: 100dvh)": { minHeight: "100dvh" }, bgcolor: "#f7f4ee" }}>

      {/* ── Sticky search bar ───────────────────────────────────── */}
      {/* Sticks below the sticky header (--navbar-height = real header height) */}
      <Box sx={{ position: "sticky", top: "var(--navbar-height, 61px)", zIndex: 100, bgcolor: "rgba(255,255,255,0.97)", backdropFilter: "blur(10px)", borderBottom: "1px solid #e7e5e4", boxShadow: "0 1px 8px rgba(0,0,0,0.06)", px: { xs: 2, sm: 3, md: 4, lg: 5 }, py: 1.25 }}>
        <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
          <TextField
            size="small"
            placeholder="Search products…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            inputRef={searchInputRef}
            slotProps={{
              htmlInput: { "aria-label": "Search products" },
              input: {
                startAdornment: <InputAdornment position="start"><FiSearch size={15} color="#94a3b8" /></InputAdornment>,
                endAdornment: searchInput
                  ? <InputAdornment position="end"><IconButton size="small" onClick={() => { setSearchInput(""); handleFiltersChange({ ...filters, searchTerm: "" }); }} aria-label="Clear search" sx={{ width: 40, height: 40, mr: -1 }}><FiX size={16} /></IconButton></InputAdornment>
                  : null,
              },
            }}
            sx={{
              flexGrow: 1, maxWidth: 440, minWidth: 0,
              "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#f8fafc", minHeight: { xs: 48, sm: 40 } },
              "& .MuiInputBase-input": { fontSize: { xs: "16px", sm: "1rem" } },
            }}
          />
          {totalCartItems > 0 && (
            <Button
              variant="contained"
              size="small"
              onClick={handleCheckout}
              startIcon={<FiShoppingCart size={14} />}
              sx={{
                textTransform: "none", borderRadius: "10px", fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0, px: { xs: 1.5, sm: 2 }, minHeight: { xs: 44, sm: "auto" }, fontSize: "0.8125rem",
                background: `linear-gradient(135deg, ${ROSE}, #b8412a)`,
                boxShadow: "0 3px 10px rgba(210, 78, 51,0.25)",
                "&:hover": { background: "linear-gradient(135deg, #b8412a, #a63c27)" },
              }}
            >
              Cart ({totalCartItems}) · Checkout
            </Button>
          )}
          {!loading && totalProducts != null && (
            <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap", ml: "auto !important", display: { xs: "none", sm: "block" } }}>
              {totalProducts} result{totalProducts !== 1 ? "s" : ""}
            </Typography>
          )}
        </Stack>
      </Box>

      {/* ── Horizontal filter strip ─────────────────────────────── */}
      <Box sx={{
        position: "sticky", top: { xs: "calc(var(--navbar-height, 61px) + 69px)", sm: "calc(var(--navbar-height, 61px) + 61px)" }, zIndex: 99, /* header + search bar (48px field on xs / 40px on sm + 20 padding + 1 border) */
        bgcolor: "rgba(253,246,236,0.97)", backdropFilter: "blur(8px)",
        borderBottom: "1px solid #e7e5e4",
        px: { xs: 2, sm: 3, md: 4, lg: 5 }, py: { xs: 0.75, sm: 1 },
      }}>
        <CategoryCircles
          categories={activeCategories}
          products={circleProducts}
          selectedSet={selectedCategorySet}
          expandedId={expandedCatId}
          onClear={() => { setExpandedCatId(null); handleFiltersChange({ ...filters, categories: [] }); }}
          onSelect={handleCircleSelect}
          lead={(() => {
            const sortOpt = SORT_OPTIONS.find((o) => o.value === filters.sortBy);
            const price = filters.priceRange;
            const priceLabel = price ? `₹${price.min.toLocaleString()}–${price.max === Infinity ? "Max" : price.max.toLocaleString()}` : "Price";
            return (
              <>
                <UtilCircle icon={FiArrowUp} label={sortOpt ? sortOpt.label.replace(/^(Price|Name): /, "") : "Sort"} active={!!filters.sortBy || sortOpen} ariaLabel="Sort options" expanded={sortOpen} onClick={() => { setSortOpen((v) => !v); setExpandedCatId(null); }} />
                <UtilCircle icon={FiTag} label={priceLabel} active={!!price} ariaLabel="Price range" onClick={(e) => setPriceAnchor(e.currentTarget)} />
                <span className="cc-sep" aria-hidden="true" />
              </>
            );
          })()}
          trail={activeFilterCount > 0 ? <UtilCircle icon={FiX} label="Clear" danger onClick={handleClearFilters} ariaLabel="Clear all filters" /> : null}
        />
        {sortOpen && (
          <div className="cc-subs" role="radiogroup" aria-label="Sort by">
            {SORT_OPTIONS.map((opt) => {
              const on = filters.sortBy === opt.value;
              return (
                <button key={opt.value || "relevance"} type="button" role="radio" aria-checked={on} className={`cc-pill ${on ? "is-active" : ""}`} onClick={() => handleFiltersChange({ ...filters, sortBy: opt.value })}>
                  {on && <FiCheck size={12} aria-hidden="true" />}{opt.label}
                </button>
              );
            })}
          </div>
        )}
        {expandedCat && !sortOpen && (
          <div className="cc-subs" role="group" aria-label={`${expandedCat.name} subcategories`}>
            <button type="button" className={`cc-pill ${selectedCategorySet.has(expandedCat.name) ? "is-active" : ""}`} aria-pressed={selectedCategorySet.has(expandedCat.name)} onClick={() => setSubSelection(expandedCat, null)}>
              All {expandedCat.name}
            </button>
            {expandedSubs.map((sub) => {
              const on = selectedCategorySet.has(sub.name);
              return (
                <button key={sub._id || sub.name} type="button" className={`cc-pill ${on ? "is-active" : ""}`} aria-pressed={on} onClick={() => setSubSelection(expandedCat, sub.name)}>
                  {on && <FiCheck size={12} aria-hidden="true" />}{sub.name}
                </button>
              );
            })}
          </div>
        )}
      </Box>

      {/* ── Price popover ─────────────────────────────────────────── */}
      <Popover
        open={Boolean(priceAnchor)}
        anchorEl={priceAnchor}
        onClose={() => setPriceAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{ paper: { className: "m-filter-sheet", sx: { mt: 1, borderRadius: 3, boxShadow: "0 8px 32px rgba(0,0,0,0.14)", border: "1px solid rgba(0,0,0,0.07)", p: { xs: 2, sm: 2.5 }, width: 320, maxWidth: "calc(100vw - 32px)", bgcolor: "#fff" } } }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
          <Typography sx={{ fontSize: { xs: "0.75rem", sm: "0.6875rem" }, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "text.disabled" }}>
            Price Range
          </Typography>
          <IconButton size="small" onClick={() => setPriceAnchor(null)} aria-label="Close price filter"
            sx={{ width: 40, height: 40, mr: -1.25, my: -1, color: "#78716c" }}>
            <FiX size={18} />
          </IconButton>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5 }}>
          <TextField
            size="small" type="number" placeholder="Min"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: "0.8rem", color: "text.disabled" }}>₹</Typography></InputAdornment> } }}
            sx={{ flex: 1, minWidth: 0, "& .MuiOutlinedInput-root": { borderRadius: "10px", pl: 1.5, minHeight: { xs: 48, sm: "auto" } }, "& input": { py: 1.25, pl: 0.5, fontSize: { xs: "16px", sm: "1rem" } } }}
          />
          <Typography sx={{ color: "text.disabled", flexShrink: 0 }}>–</Typography>
          <TextField
            size="small" type="number" placeholder="Max"
            value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Typography sx={{ fontSize: "0.8rem", color: "text.disabled" }}>₹</Typography></InputAdornment> } }}
            sx={{ flex: 1, minWidth: 0, "& .MuiOutlinedInput-root": { borderRadius: "10px", pl: 1.5, minHeight: { xs: 48, sm: "auto" } }, "& input": { py: 1.25, pl: 0.5, fontSize: { xs: "16px", sm: "1rem" } } }}
          />
        </Box>
        <Box sx={{ display: "flex", gap: 1.5 }}>
          {filters.priceRange && (
            <Button variant="outlined" fullWidth onClick={() => { handleFiltersChange({ ...filters, priceRange: null }); setPriceAnchor(null); }}
              sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 600, minHeight: { xs: 44, sm: "auto" }, borderColor: "rgba(0,0,0,0.15)", color: "#78716c", "&:hover": { borderColor: "#ef4444", color: "#ef4444" } }}>
              Clear
            </Button>
          )}
          <Button
            variant="contained" fullWidth
            disabled={!priceMin && !priceMax}
            onClick={() => {
              const min = parseFloat(priceMin) || 0;
              const max = parseFloat(priceMax) || Infinity;
              handleFiltersChange({ ...filters, priceRange: { min, max } });
              setPriceAnchor(null);
            }}
            sx={{
              textTransform: "none", borderRadius: "10px", fontWeight: 700, minHeight: { xs: 44, sm: "auto" },
              background: `linear-gradient(135deg, ${ROSE}, #b8412a)`,
              boxShadow: "none",
              "&:hover": { background: "linear-gradient(135deg, #b8412a, #a63c27)" },
              "&.Mui-disabled": { bgcolor: "#e7e5e4", background: "#e7e5e4", color: "#57534e", opacity: 1 },
            }}
          >
            Apply
          </Button>
        </Box>
        {!priceMin && !priceMax && (
          <Typography variant="caption" sx={{ display: "block", mt: 1.25, color: "text.secondary" }}>
            Enter a min or max price to apply.
          </Typography>
        )}
      </Popover>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <Box sx={{ px: { xs: 2, sm: 3, md: 4, lg: 5 }, pt: { xs: 2.5, sm: 3 }, pb: { xs: 12, sm: 3 } }}>
        {/* ── products area ── */}
        <Box sx={{ minWidth: 0 }}>

        {/* Page heading row */}
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 2.5 }}>
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.25}>
            <Box sx={{ width: 34, height: 34, borderRadius: 2, bgcolor: "rgba(210, 78, 51,0.08)", display: "flex", alignItems: "center", justifyContent: "center", color: ROSE }}>
              <FiGrid size={17} />
            </Box>
            <Box>
              <Typography variant="h5" component="h1" sx={{ fontWeight: 800, color: "#1c1917", lineHeight: 1.15, overflowWrap: "anywhere", fontSize: { xs: "1.375rem", sm: "clamp(1rem, 1.5vw, 1.25rem)" } }}>
                {pageHeading}
              </Typography>
              {!loading && totalProducts != null && (
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {totalProducts} item{totalProducts !== 1 ? "s" : ""}
                </Typography>
              )}
            </Box>
          </Stack>
        </Stack>

        {/* Guest banner */}
        {!isAuthenticated && (
          <Alert severity="info" icon={<FiStar size={16} />}
            sx={{ mb: 2.5, borderRadius: 2.5, bgcolor: "rgba(210, 78, 51,0.05)", border: "1px solid rgba(210, 78, 51,0.15)", color: "#b8412a", "& .MuiAlert-icon": { color: ROSE }, "& .MuiAlert-message": { fontSize: "0.875rem", overflowWrap: "anywhere" } }}>
            Browse freely —{" "}
            <Box component="a" href="/login" sx={{ color: ROSE, fontWeight: 700, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
              sign in
            </Box>{" "}
            to save your wishlist — or just check out as a guest.
          </Alert>
        )}

        {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>{error}</Alert>}

        {/* ── Product Grid ── */}
        {loading ? (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,1fr)", sm: "repeat(3,1fr)", md: "repeat(4,1fr)", lg: "repeat(5,1fr)" }, gap: { xs: 1.5, md: 2 } }} aria-busy="true">
            {Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)}
          </Box>
        ) : (
          <>
            {/* No filter results */}
            {filteredProducts.length === 0 && hasActiveFilters && (
              <Box sx={{ textAlign: "center", py: { xs: 6, sm: 10 }, px: { xs: 2, sm: 0 } }}>
                <Box sx={{ width: 80, height: 80, borderRadius: "50%", bgcolor: "rgba(210, 78, 51,0.06)", display: "flex", alignItems: "center", justifyContent: "center", mx: "auto", mb: 2 }}>
                  <FiSearch size={32} color={ROSE} />
                </Box>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700, color: "#1c1917", mb: 0.5 }}>No products found</Typography>
                <Typography sx={{ color: "text.secondary", mb: 3, fontSize: { xs: "0.9375rem", sm: "1rem" }, overflowWrap: "anywhere" }}>
                  {filters.searchTerm ? `No results for "${filters.searchTerm}"` : "Try adjusting your filters"}
                </Typography>
                <Button variant="outlined" onClick={handleClearFilters} startIcon={<FiX size={14} />}
                  sx={{ textTransform: "none", borderRadius: 2, borderColor: ROSE, color: ROSE, minHeight: { xs: 44, sm: "auto" }, px: 2.5, "&:hover": { bgcolor: "rgba(210, 78, 51,0.05)" } }}>
                  Clear filters
                </Button>
              </Box>
            )}

            {/* Empty store */}
            {(products?.length || 0) === 0 && !hasActiveFilters && !error && (
              <Box sx={{ textAlign: "center", py: { xs: 6, sm: 10 }, px: { xs: 2, sm: 0 } }}>
                <Box sx={{ width: 80, height: 80, borderRadius: "50%", bgcolor: "rgba(210, 78, 51,0.06)", display: "flex", alignItems: "center", justifyContent: "center", mx: "auto", mb: 2 }}>
                  <FiPackage size={32} color={ROSE} />
                </Box>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 700, color: "#1c1917", mb: 0.5 }}>No products yet</Typography>
                <Typography sx={{ color: "text.secondary" }}>Check back soon — new arrivals are on their way.</Typography>
              </Box>
            )}

            {/* Grid */}
            {filteredProducts.length > 0 && (
              <>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,1fr)", sm: "repeat(3,1fr)", md: "repeat(4,1fr)", lg: "repeat(5,1fr)" }, gap: { xs: 1.5, md: 2 } }}>
                  {filteredProducts.map((product, idx) => (
                    <ProductCard
                      key={product._id}
                      priority={idx < 4}
                      product={product}
                      quantityInCart={getQty(product._id)}
                      onAddToCart={handleAddToCart}
                      onRemoveFromCart={handleRemoveFromCart}
                      onImageClick={handleImageClick}
                      onShowToast={handleShowToast}
                      isWishlisted={wishlistIds.has(product._id)}
                    />
                  ))}
                  {loadingMore && Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={`more-${i}`} />)}
                </Box>

                {hasMore && <Box ref={sentinelRef} sx={{ height: 1, mt: 2 }} aria-hidden="true" />}

                {!hasMore && filteredProducts.length > PAGE_SIZE && (
                  <Typography variant="body2" align="center" sx={{ color: "text.secondary", mt: 4, pb: 2 }}>
                    ✓ All {totalProducts ?? filteredProducts.length} products shown
                  </Typography>
                )}
              </>
            )}
          </>
        )}
        </Box>
      </Box>

      {/* ── Image Modal ────────────────────────────────────────────── */}
      <Suspense
        fallback={
          showImageModal ? (
            <QuickViewLoading
              onClose={() => { setShowImageModal(false); setSelectedProduct(null); }}
            />
          ) : null
        }
      >
        <ImageCarouselModal
          show={showImageModal}
          onHide={() => { setShowImageModal(false); setSelectedProduct(null); }}
          images={selectedProduct?.images || (selectedProduct?.image ? [selectedProduct.image] : [])}
          productName={selectedProduct?.name || "Product Images"}
          initialIndex={0}
        />
      </Suspense>

      {/* ── Toast notification ─────────────────────────────────────── */}
      {showToast && (
        <Box role="status" aria-live="polite"
          sx={{
            position: "fixed", bottom: { xs: 96, sm: 24 }, right: { xs: 16, sm: 24 }, left: { xs: 16, sm: "auto" }, zIndex: 9999,
            display: "flex", alignItems: "center", gap: 1.25,
            px: 2, py: 1.25, borderRadius: 2.5,
            bgcolor: toastType === "success" ? "#1c1917" : "#7f1d1d",
            color: "#fff", boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            minWidth: { xs: 0, sm: 220 }, maxWidth: { xs: "calc(100vw - 32px)", sm: 320 },
            animation: "slideUp 0.25s ease",
            "@keyframes slideUp": { from: { opacity: 0, transform: "translateY(12px)" }, to: { opacity: 1, transform: "translateY(0)" } },
          }}>
          <Box sx={{ width: 22, height: 22, borderRadius: "50%", bgcolor: toastType === "success" ? "#10b981" : "#ef4444", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {toastType === "success" ? <FiCheck size={12} strokeWidth={3} /> : <FiAlertCircle size={12} />}
          </Box>
          <Typography variant="body2" sx={{ flexGrow: 1, fontWeight: 500 }}>{toastMsg}</Typography>
          <IconButton size="small" onClick={() => setShowToast(false)} aria-label="Dismiss" sx={{ color: "rgba(255,255,255,0.6)", width: 40, height: 40, mr: -1, "&:hover": { color: "#fff" } }}>
            <FiX size={14} />
          </IconButton>
        </Box>
      )}
      </Box>
    </>
  );
};

export default React.memo(ProductListing);
