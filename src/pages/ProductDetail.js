import { useState, useEffect, lazy, Suspense, useRef, useContext } from "react";
import { useParams, useNavigate, Link as RouterLink } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { DotsLoader, PageLoader } from "../components/Loader";
import {
  FiShoppingCart,
  FiHeart,
  FiShare2,
  FiChevronLeft,
  FiChevronRight,
  FiCheck,
  FiPackage,
  FiTruck,
  FiShield,
  FiRefreshCw,
  FiPlus,
  FiMinus,
  FiZoomIn,
  FiBox,
  FiBell,
  FiStar,
} from "react-icons/fi";
import { addToCart } from "../features/cartSlice";
import { StarRating } from "../components/reviews/StarRating";
import { useGetProductQuery, useNotifyBackInStockMutation } from "../services/productsApi";
import { useGetRatingSummaryQuery } from "../services/reviewsApi";
import {
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
} from "../services/accountApi";
import { errMsg } from "../app/baseApi";
import { onImgError } from "../utils/imageFallback";
import { buildCloudinaryUrl } from "../components/OptimizedImage";
import SEOHead, {
  generateProductStructuredData,
  generateBreadcrumbStructuredData,
  getBaseUrl,
} from "../components/SEOHead";
import { buildProductFaq, faqJsonLd } from "../utils/productFaq";
import { productPath } from "../utils/productLink";
import { effectiveKeywords, effectiveMetaDescription } from "../utils/seoFallback";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed";
import { useLazySection } from "../hooks/useLazySection";
import DeliveryEstimator from "../components/DeliveryEstimator";
import { ToastContext } from "../context/ToastContext";

import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import MuiLink from "@mui/material/Link";
import Chip from "@mui/material/Chip";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Skeleton from "@mui/material/Skeleton";
import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Tooltip from "@mui/material/Tooltip";

const ProductRecommendations = lazy(() => import("../components/ProductRecommendations"));
const ProductQnA = lazy(() => import("../components/ProductQnA"));
const Header = lazy(() => import("../components/Header"));
const ReviewList = lazy(() => import("../components/reviews/ReviewList"));
const ImageCarouselModal = lazy(() => import("../components/ImageCarouselModal"));

// ─── Design tokens ──────────────────────────────────────────────────────────
const PRIMARY      = "#c2432b";
const PRIMARY_DARK = "#b8412a";
const PRIMARY_BG   = "rgba(210, 78, 51,0.07)";
const SUCCESS      = "#065f46";
const SUCCESS_BG   = "#d1fae5";
const WARNING      = "#92400e";
const WARNING_BG   = "#fef3c7";
const DANGER       = "#dc2626";
const DANGER_BG    = "#fee2e2";
const BORDER       = "rgba(0,0,0,0.08)";

// ─── Type-scale helpers ──────────────────────────────────────────────────────
const T = {
  label:      { fontSize: "0.8125rem", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em", color: "text.secondary" },
  body:       { fontSize: { xs: "0.875rem", md: "0.875rem" }, lineHeight: 1.6, color: "#46473f" },
  supporting: { fontSize: { xs: "0.8125rem", md: "0.75rem" }, color: "#5b5d58", lineHeight: 1.45 },
  badge:      { fontSize: { xs: "0.75rem", md: "0.6875rem" } },
};

const TRUST_ITEMS = [
  { icon: <FiTruck  size={20} />, label: "Pan-India Delivery", sub: "Shipping by distance"  },
  { icon: <FiShield size={20} />, label: "Secure Payment",   sub: "100% Safe Checkout"     },
  { icon: <FiRefreshCw size={20} />, label: "Easy Returns",  sub: "7-Day Return Policy"    },
  { icon: <FiCheck  size={20} />, label: "Quality Assured",  sub: "Handcrafted with care"  },
];

// ─── TabPanel ────────────────────────────────────────────────────────────────
function TabPanel({ children, value, index }) {
  return (
    <Box role="tabpanel" hidden={value !== index} id={`pdp-tabpanel-${index}`} aria-labelledby={`pdp-tab-${index}`}>
      {value === index && <Box sx={{ pt: { xs: 2, md: 3 } }}>{children}</Box>}
    </Box>
  );
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
function PDPSkeleton() {
  return (
    <Box sx={{ mt: 2 }}>
      <Grid container spacing={4} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Skeleton variant="rectangular" width="100%" sx={{ aspectRatio: { xs: "1 / 1", md: "4 / 5" }, borderRadius: "12px" }} />
          <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} variant="rectangular" width={68} height={68} sx={{ borderRadius: "8px", flexShrink: 0 }} />
            ))}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={2}>
            <Skeleton variant="rounded" width={90} height={22} sx={{ borderRadius: 9999 }} />
            <Skeleton variant="text" width="85%" height={36} />
            <Skeleton variant="text" width="50%" height={44} />
            <Skeleton variant="text" width={110} height={26} />
            <Skeleton variant="text" width="100%" height={1} />
            <Skeleton variant="text" width="100%" height={16} />
            <Skeleton variant="text" width="90%" height={16} />
            <Skeleton variant="text" width="70%" height={16} />
            <Skeleton variant="rounded" width="100%" height={48} sx={{ borderRadius: "12px", mt: 1 }} />
            <Skeleton variant="rounded" width="100%" height={48} sx={{ borderRadius: "12px" }} />
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

// ─── Instant preview ─────────────────────────────────────────────────────────
// When the shopper arrives from a listing/home grid, that product is already
// in the RTK Query cache. Render its image/name/price immediately while the
// authoritative detail fetch (stock, variants, reviews…) completes, instead
// of a full skeleton. Buy actions stay skeletonised: listing data must never
// drive a purchase decision.
function PDPPreview({ product }) {
  const rawImage = product.images?.[0]?.url || product.image?.url || product.image || null;
  const imageUrl = rawImage ? buildCloudinaryUrl(rawImage, 900) || rawImage : null;
  const hasDiscount = product.compareAtPrice > product.price;
  return (
    <Box sx={{ mt: 2 }} aria-busy="true">
      <Grid container spacing={4} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper
            elevation={0}
            sx={{
              position: "relative", aspectRatio: { xs: "1 / 1", md: "4 / 5" }, borderRadius: "12px", bgcolor: "#fff",
              overflow: "hidden", border: `0.5px solid ${BORDER}`,
            }}
          >
            {imageUrl ? (
              <Box
                component="img"
                src={imageUrl}
                alt={product.name}
                fetchPriority="high"
                loading="eager"
                onError={onImgError}
                sx={{ width: "100%", height: "100%", objectFit: { xs: "cover", md: "contain" }, p: { xs: 0, md: 3 } }}
              />
            ) : (
              <Skeleton variant="rectangular" width="100%" height="100%" />
            )}
          </Paper>
          <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} variant="rectangular" width={68} height={68} sx={{ borderRadius: "8px", flexShrink: 0 }} />
            ))}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack spacing={2}>
            {product.category && (
              <Chip
                label={product.category}
                size="small"
                sx={{
                  alignSelf: "flex-start", bgcolor: PRIMARY_BG, color: PRIMARY,
                  border: "1px solid rgba(210, 78, 51,0.2)", fontWeight: 500, ...T.badge,
                }}
              />
            )}
            <Typography
              component="h1"
              sx={{ fontSize: "1.5rem", fontWeight: 600, color: "text.primary", lineHeight: 1.3, overflowWrap: "anywhere" }}
            >
              {product.name}
            </Typography>
            {product.price != null && (
              <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.25 }}>
                <Typography sx={{ fontSize: "1.875rem", fontWeight: 700, color: PRIMARY, lineHeight: 1, letterSpacing: "-0.02em" }}>
                  ₹{product.price.toLocaleString("en-IN")}
                </Typography>
                {hasDiscount && (
                  <Typography sx={{ fontSize: "1.0625rem", color: "#94a3b8", textDecoration: "line-through", lineHeight: 1 }}>
                    ₹{product.compareAtPrice.toLocaleString("en-IN")}
                  </Typography>
                )}
              </Stack>
            )}
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <DotsLoader size="sm" />
              <Typography sx={{ ...T.supporting, color: "text.secondary" }}>
                Loading full details…
              </Typography>
            </Stack>
            <Skeleton variant="text" width="100%" height={16} />
            <Skeleton variant="text" width="90%" height={16} />
            <Skeleton variant="text" width="70%" height={16} />
            <Skeleton variant="rounded" width="100%" height={48} sx={{ borderRadius: "12px", mt: 1 }} />
            <Skeleton variant="rounded" width="100%" height={48} sx={{ borderRadius: "12px" }} />
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

// ─── Breadcrumb ──────────────────────────────────────────────────────────────
function PDPBreadcrumb({ category, subCategory, productName }) {
  return (
    <Breadcrumbs aria-label="breadcrumb" sx={{ mb: { xs: 1.5, md: 3 }, overflowX: "auto", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" }, "& .MuiBreadcrumbs-separator": { color: "#6f7169", mx: 0.5 }, "& .MuiBreadcrumbs-ol": { flexWrap: "nowrap", rowGap: 0 }, "& .MuiBreadcrumbs-li": { whiteSpace: "nowrap" }, "& .MuiBreadcrumbs-li a": { display: "inline-flex", alignItems: "center", minHeight: { xs: 32, md: "auto" } } }}>
      <MuiLink component={RouterLink} to="/" underline="hover"
        sx={{ fontSize: { xs: "0.75rem", md: "0.8125rem" }, color: "#5b5d58" }}>Home</MuiLink>
      <MuiLink component={RouterLink} to="/products" underline="hover"
        sx={{ fontSize: { xs: "0.75rem", md: "0.8125rem" }, color: "#5b5d58" }}>Products</MuiLink>
      {category && (
        <MuiLink component={RouterLink} to={`/products?category=${encodeURIComponent(category)}`} underline="hover"
          sx={{ fontSize: { xs: "0.75rem", md: "0.8125rem" }, color: "#5b5d58" }}>{category}</MuiLink>
      )}
      {subCategory && (
        <MuiLink component={RouterLink} to={`/products?category=${encodeURIComponent(category)}&subCategory=${encodeURIComponent(subCategory)}`} underline="hover"
          sx={{ fontSize: { xs: "0.75rem", md: "0.8125rem" }, color: "#5b5d58" }}>{subCategory}</MuiLink>
      )}
      {productName && (
        <Typography sx={{ fontSize: "0.8125rem", fontWeight: 500, color: "text.primary", maxWidth: { xs: 110, md: 200 }, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {productName}
        </Typography>
      )}
    </Breadcrumbs>
  );
}

// ─── Quantity Selector ───────────────────────────────────────────────────────
function QuantitySelector({ value, onChange, min = 1, max = 99, disabled = false }) {
  return (
    <Stack
      direction="row" role="group" aria-label="Quantity"
      sx={{ alignItems: "center",
        border: `1px solid ${BORDER}`,
        borderRadius: "10px",
        overflow: "hidden",
        bgcolor: "#fff",
        display: "inline-flex",
        height: { xs: 44, md: 40 },
      }}
    >
      <IconButton size="small" onClick={() => onChange(Math.max(min, value - 1))} disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        sx={{ borderRadius: 0, width: { xs: 44, md: 40 }, height: { xs: 44, md: 40 }, color: "text.secondary",
          "&:hover": { bgcolor: PRIMARY_BG, color: PRIMARY },
          "&.Mui-disabled": { opacity: 0.35 } }}>
        <FiMinus size={13} />
      </IconButton>
      <Box aria-live="polite"
        sx={{ minWidth: 40, height: { xs: 44, md: 40 }, display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 600, fontSize: "0.9375rem", color: "text.primary",
          borderLeft: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`,
          fontVariantNumeric: "tabular-nums" }}>
        {value}
      </Box>
      <IconButton size="small" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max}
        aria-label="Increase quantity"
        sx={{ borderRadius: 0, width: { xs: 44, md: 40 }, height: { xs: 44, md: 40 }, color: "text.secondary",
          "&:hover": { bgcolor: PRIMARY_BG, color: PRIMARY },
          "&.Mui-disabled": { opacity: 0.35 } }}>
        <FiPlus size={13} />
      </IconButton>
    </Stack>
  );
}

// ─── Trust badge card ────────────────────────────────────────────────────────
function TrustGrid() {
  return (
    <Paper elevation={0} sx={{ border: `0.5px solid ${BORDER}`, borderRadius: "12px", overflow: "hidden", bgcolor: "#fff" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
        {TRUST_ITEMS.map((item, i) => (
          <Box key={item.label} sx={{
            p: { xs: 1.5, md: 1.75 },
            display: "flex", alignItems: "flex-start", gap: 1.25,
            borderRight: i % 2 === 0 ? `0.5px solid ${BORDER}` : "none",
            borderBottom: i < 2 ? `0.5px solid ${BORDER}` : "none",
          }}>
            <Box sx={{ color: PRIMARY, flexShrink: 0, mt: 0.125 }}>{item.icon}</Box>
            <Box>
              <Typography sx={{ fontSize: "0.8125rem", fontWeight: 700, color: "text.primary", lineHeight: 1.3, mb: 0.25 }}>
                {item.label}
              </Typography>
              <Typography sx={T.supporting}>{item.sub}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { addProduct } = useRecentlyViewed();
  const { ref: qnaRef, inView: qnaInView } = useLazySection();
  const { ref: recoRef, inView: recoInView } = useLazySection();
  const { addSuccess, addError } = useContext(ToastContext);

  const isAuthenticated = useSelector((state) => !!state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const userName = useSelector((state) => state.auth.user?.name || state.auth.user?.email || "Customer");

  // Cached per product id and refreshed on window focus (live stock). `currentData` is the data
  // for THIS id only, so navigating between products never flashes the previous product.
  const {
    currentData: product,
    isFetching: productFetching,
    error: productError,
  } = useGetProductQuery(id, { skip: !id, refetchOnFocus: true });
  const loading = productFetching && !product;
  const error = productError ? errMsg(productError, "Failed to load product") : null;
  // Instant-preview source: the same product as already cached by a listing /
  // home grid query (productFeed pages, getProducts, recommendation lists).
  // Only used while the detail fetch is in flight; never for buying logic.
  const previewProduct = useSelector((state) => {
    if (!id || product) return null;
    for (const query of Object.values(state.api?.queries || {})) {
      const data = query?.data;
      if (!data) continue;
      const lists = data.pages
        ? data.pages.map((page) => page?.products || [])
        : data.products
          ? [data.products]
          : Array.isArray(data)
            ? [data]
            : [];
      for (const list of lists) {
        const hit = list.find((p) => p && (p._id === id || p.slug === id));
        if (hit) return hit;
      }
    }
    return null;
  });
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const { data: ratingStatsData } = useGetRatingSummaryQuery(id, { skip: !id });
  const ratingStats = ratingStatsData ?? null;
  const { data: wishlist } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const isWishlisted = !!product && !!wishlist?.some((p) => (typeof p === "object" ? p._id : p) === product._id);
  const [addToWishlist] = useAddToWishlistMutation();
  const [removeFromWishlist] = useRemoveFromWishlistMutation();
  const [notifyBackInStock] = useNotifyBackInStockMutation();
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyStatus, setNotifyStatus] = useState(null);
  const [customNote, setCustomNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [descExpanded, setDescExpanded] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedHoopSize, setSelectedHoopSize] = useState(null);
  const [selectedStringSize, setSelectedStringSize] = useState(null);
  const thumbsRef = useRef(null);
  const touchStartRef = useRef(null);
  const swipedRef = useRef(false);

  // Record the product in "recently viewed" once per product (not on every background refetch)
  useEffect(() => {
    if (product) addProduct(product);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  useEffect(() => {
    if (!product?.showColorPickerToUsers || !product?.colors?.length) return;
    const first = product.colors.find((c) => c.visibleToUsers);
    if (first) setSelectedColor(first);
    // Keyed on the id: a background refetch (e.g. stock changed) must not reset the shopper's choice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  useEffect(() => {
    if (!product?.showHoopSizePicker || !product?.hoopSizes?.length) return;
    setSelectedHoopSize(product.hoopSizes[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  // Jasmine / Mullai string: pre-select the shortest length when the product loads
  useEffect(() => {
    if (!product?.showStringSizePicker || !product?.stringSizes?.length) return;
    setSelectedStringSize(Math.min(...product.stringSizes.map((s) => s.inches)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?._id]);

  // Price follows the chosen string length; ordinary products keep their base price
  const hasStringSizes = !!product?.showStringSizePicker && product?.stringSizes?.length > 0;
  const stringEntry = hasStringSizes ? product.stringSizes.find((s) => s.inches === selectedStringSize) : null;
  const displayPrice = stringEntry ? stringEntry.price : product?.price;

  useEffect(() => {
    if (!thumbsRef.current) return;
    const strip = thumbsRef.current;
    const active = strip.querySelector("[data-active='true']");
    // Scroll the thumbnail strip only — scrollIntoView can drag the window.
    if (active) strip.scrollTo({ left: active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
  }, [selectedImageIndex]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (product.showHoopSizePicker && product.hoopSizes?.length > 0 && !selectedHoopSize) {
      addSuccess("Please select a hoop size before adding to cart.", "Select size");
      return;
    }
    if (hasStringSizes && !stringEntry) {
      addSuccess("Please select a string length before adding to cart.", "Select size");
      return;
    }
    setAddingToCart(true);
    try {
      dispatch(addToCart({
        // cart lines carry the price of the chosen length (server re-validates at checkout)
        product: stringEntry ? { ...product, price: stringEntry.price } : product,
        selectedStringSize: stringEntry ? stringEntry.inches : undefined,
        quantity,
        customNote: customNote.trim() || undefined,
        selectedHoopSize: product.showHoopSizePicker ? selectedHoopSize : undefined,
      }));
      addSuccess(`${product.name} added to cart!`, "Added to Cart", {
        duration: 5000,
        action: { label: "View cart", onClick: () => navigate("/checkout") },
      });
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    // All available stock already in cart: adding again would overshoot stock.
    const inCart = cartItems.filter((i) => i.product._id === product?._id).reduce((n, i) => n + i.quantity, 0);
    if (!(product?.trackInventory !== false && product?.stock > 0 && inCart >= product.stock)) {
      await handleAddToCart();
    }
    navigate("/checkout");
  };

  const handleWishlistToggle = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    setWishlistLoading(true);
    try {
      if (isWishlisted) {
        await removeFromWishlist(product._id).unwrap();
        addSuccess("Removed from wishlist", "Wishlist");
      } else {
        await addToWishlist({ product }).unwrap();
        addSuccess("Saved to wishlist!", "Wishlist");
      }
    } catch {
      addError("Could not update wishlist. Try again.", "Error");
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleNotifyMe = async (e) => {
    e.preventDefault();
    if (!notifyEmail) return;
    setNotifyStatus("loading");
    try {
      await notifyBackInStock({ id, email: notifyEmail }).unwrap();
      setNotifyStatus("success");
    } catch {
      setNotifyStatus("error");
    }
  };

  const handleShare = async () => {
    try {
      if (window.Capacitor?.isNativePlatform?.()) {
        const { shareProduct } = await import("../native/native");
        await shareProduct({ title: product.name, text: product.description, pathname: window.location.pathname });
        return;
      }
    } catch { /* fall through to web share */ }
    if (navigator.share) {
      try { await navigator.share({ title: product.name, text: product.description, url: window.location.href }); }
      catch { /* cancelled */ }
    } else {
      navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
      addSuccess("Link copied to clipboard!", "Shared");
    }
  };

  const getImages = () => {
    if (product?.images?.length > 0) return product.images;
    if (product?.image?.url) return [product.image];
    return [];
  };

  const handleKeyNav = (e) => {
    const imgs = getImages();
    if (e.key === "ArrowLeft") setSelectedImageIndex((p) => (p > 0 ? p - 1 : imgs.length - 1));
    if (e.key === "ArrowRight") setSelectedImageIndex((p) => (p < imgs.length - 1 ? p + 1 : 0));
  };

  // ── Loading ──
  if (loading) {
    return (
      <>
        <SEOHead
          title={previewProduct ? `${previewProduct.name} - Infinity Craft Space` : "Loading product… | Infinity Craft Space"}
          description={previewProduct?.description || "Loading this handmade product from Infinity Craft Space."}
          noindex
        />
        <Suspense fallback={null}><Header /></Suspense>
        <Box component="main" id="main-content" tabIndex={-1} sx={{ bgcolor: "#fafaf9", minHeight: "100vh", "@supports (height: 100dvh)": { minHeight: "100dvh" }, pb: 5 }}>
          <Container maxWidth="lg" sx={{ pt: { xs: 3, md: 4 }, pb: 10 }}>
            {previewProduct ? <PDPPreview product={previewProduct} /> : <PDPSkeleton />}
          </Container>
        </Box>
      </>
    );
  }

  // ── Error / Not Found ──
  if (error || !product) {
    return (
      <>
        <SEOHead
          title={error ? "Couldn't load product | Infinity Craft Space" : "Product not found | Infinity Craft Space"}
          description="This product could not be found at Infinity Craft Space. Browse our handmade and customisable crafts and gifts instead."
          noindex
        />
        <Suspense fallback={null}><Header /></Suspense>
        <Box component="main" id="main-content" tabIndex={-1} sx={{ bgcolor: "#fafaf9", minHeight: "100vh", "@supports (height: 100dvh)": { minHeight: "100dvh" } }}>
          <Container maxWidth="lg" sx={{ pt: { xs: 2, md: 4 }, px: { xs: 2, md: 3 } }}>
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              textAlign: "center", py: 12, minHeight: "50vh" }}>
              <Box sx={{ width: 80, height: 80, bgcolor: PRIMARY_BG, color: PRIMARY, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center", mb: 3 }}>
                <FiBox size={40} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 1.5 }}>
                {error ? "Couldn't load product" : "Product not found"}
              </Typography>
              <Typography sx={{ ...T.body, maxWidth: 400, mb: 4 }}>
                {error || "The product you're looking for doesn't exist or has been removed."}
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", justifyContent: "center" }}>
                <Button variant="contained" size="large" onClick={() => navigate("/products")}
                  sx={{ bgcolor: PRIMARY, "&:hover": { bgcolor: PRIMARY_DARK }, borderRadius: "10px", fontWeight: 600, px: 4 }}>
                  Browse Products
                </Button>
                {(() => {
                  // Dead slug links (e.g. /product/crochet-bouquet from old banners):
                  // offer a search for the first word instead of a dead end.
                  const term = /^[0-9a-f]{24}$/i.test(id || "") ? "" : (id || "").split("-")[0];
                  return term ? (
                    <Button variant="outlined" size="large"
                      onClick={() => navigate(`/products?search=${encodeURIComponent(term)}`)}
                      sx={{ color: PRIMARY, borderColor: PRIMARY, borderRadius: "10px", fontWeight: 600, px: 4, textTransform: "none" }}>
                      Search for “{term}”
                    </Button>
                  ) : null;
                })()}
              </Stack>
            </Box>
          </Container>
        </Box>
      </>
    );
  }

  const images = getImages();
  const quantityInCart = cartItems.filter((item) => item.product._id === product._id).reduce((n, item) => n + item.quantity, 0);
  const isOutOfStock = product.trackInventory !== false && product.stock <= 0;
  // Every available unit is already in the cart — "Add More" would be a lie.
  const allStockInCart = product.trackInventory !== false && product.stock > 0 && quantityInCart >= product.stock;
  const productFaq = buildProductFaq(product); // powers the visible "Quick answers" + FAQPage markup
  const isLowStock = product.trackInventory !== false && product.stock > 0 && product.stock <= (product.lowStockThreshold || 5);
  const DESC_LIMIT = 280;
  const isLongDesc = (product.description || "").length > DESC_LIMIT;

  return (
    <>
      <SEOHead
        title={product.seoTitle?.trim() || `${product.name} - Infinity Craft Space`}
        description={effectiveMetaDescription(product)}
        keywords={effectiveKeywords(product).join(", ")}
        type="product"
        price={displayPrice}
        availability={isOutOfStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"}
        rating={ratingStats?.averageRating}
        reviewCount={ratingStats?.reviewCount}
        image={images[0]?.url}
        url={`${getBaseUrl()}${productPath(product)}`}
        canonical={`${getBaseUrl()}${productPath(product)}`}
        structuredData={{
          "@context": "https://schema.org",
          "@graph": [
            {
              ...generateProductStructuredData(product, []),
              aggregateRating: ratingStats?.reviewCount > 0 ? {
                "@type": "AggregateRating",
                ratingValue: ratingStats.averageRating,
                reviewCount: ratingStats.reviewCount,
                bestRating: 5,
                worstRating: 1,
              } : undefined,
            },
            ...(faqJsonLd(productFaq) ? [faqJsonLd(productFaq)] : []),
            generateBreadcrumbStructuredData([
              { name: "Home", url: getBaseUrl() },
              { name: "Products", url: `${getBaseUrl()}/products` },
              ...(product.category ? [{ name: product.category, url: `${getBaseUrl()}/products?category=${encodeURIComponent(product.category)}` }] : []),
              { name: product.name, url: `${getBaseUrl()}${productPath(product)}` },
            ]),
          ],
        }}
      />

      <Suspense fallback={null}><Header /></Suspense>

      <Box component="main" id="main-content" tabIndex={-1} sx={{ bgcolor: "#fafaf9", minHeight: "100vh", "@supports (height: 100dvh)": { minHeight: "100dvh" }, pb: { xs: 13, md: 10 }, overflowX: "clip" }}>
        <Container maxWidth="lg" sx={{ pt: { xs: 1.5, md: 4 }, px: { xs: 2, md: 3 } }}>

          <PDPBreadcrumb category={product.category} subCategory={product.subCategory} productName={product.name} />

          {/* ══ HERO: Gallery + Info ══════════════════════════════════════════ */}
          <Grid container spacing={{ xs: 2, md: 4 }} sx={{ alignItems: "flex-start" }}>

            {/* ── IMAGE GALLERY (left ~55%) ────────────────────────────────── */}
            <Grid size={{ xs: 12, md: 7 }} onKeyDown={handleKeyNav} tabIndex={-1} sx={{ outline: "none" }}>

              {/* Main image */}
              <Paper
                elevation={0}
                onTouchStart={(e) => { touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; swipedRef.current = false; }}
                onTouchEnd={(e) => {
                  const s = touchStartRef.current;
                  touchStartRef.current = null;
                  if (!s || images.length < 2) return;
                  const dx = e.changedTouches[0].clientX - s.x;
                  const dy = e.changedTouches[0].clientY - s.y;
                  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
                    swipedRef.current = true; // don't open the modal after a swipe
                    setSelectedImageIndex((prev) => dx < 0
                      ? (prev < images.length - 1 ? prev + 1 : 0)
                      : (prev > 0 ? prev - 1 : images.length - 1));
                  }
                }}
                onClick={() => { if (!swipedRef.current && images.length > 0) setShowImageModal(true); }}
                role="button" tabIndex={0} aria-label="Open full-screen image viewer"
                onKeyDown={(e) => e.key === "Enter" && setShowImageModal(true)}
                sx={{
                  position: "relative",
                  aspectRatio: { xs: "1 / 1", md: "4 / 5" },
                  borderRadius: { xs: "16px", md: "12px" },
                  bgcolor: "#fff",
                  overflow: "hidden",
                  cursor: images.length > 0 ? "zoom-in" : "default",
                  border: `0.5px solid ${BORDER}`,
                  outline: "none",
                  "&:hover .gallery-img": { transform: "scale(1.05)" },
                  "&:hover .zoom-hint": { opacity: 1, transform: "translateY(0)" },
                  "&:hover .gallery-arrow": { opacity: 1, transform: "translateY(-50%) scale(1)" },
                  transition: "box-shadow 200ms",
                  "&:hover": { boxShadow: "0 8px 32px rgba(0,0,0,0.10)" },
                }}
              >
                {images.length > 0 ? (
                  <Box component="img" onError={onImgError} className="gallery-img"
                    src={images[selectedImageIndex]?.url}
                    alt={`${product.name} — image ${selectedImageIndex + 1}`}
                    fetchPriority={selectedImageIndex === 0 ? "high" : "auto"}
                    loading={selectedImageIndex === 0 ? "eager" : "lazy"}
                    sx={{ width: "100%", height: "100%", objectFit: { xs: "cover", md: "contain" }, p: { xs: 0, md: 3 },
                      transition: "transform 400ms cubic-bezier(0.25,0.46,0.45,0.94)" }}
                  />
                ) : (
                  <Box sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column",
                    alignItems: "center", justifyContent: "center", gap: 1.5, color: "text.disabled" }}>
                    <FiPackage size={56} />
                    <Typography sx={T.body}>No image available</Typography>
                  </Box>
                )}

                {/* Zoom hint */}
                {images.length > 0 && (
                  <Box className="zoom-hint" aria-hidden="true"
                    sx={{ position: "absolute", bottom: 14, right: 14,
                      bgcolor: "rgba(255,255,255,0.92)", backdropFilter: "blur(8px)",
                      px: 1.25, py: 0.625, borderRadius: "8px",
                      display: "flex", alignItems: "center", gap: 0.75,
                      pointerEvents: "none", opacity: 0, transform: "translateY(4px)",
                      transition: "opacity 120ms, transform 120ms",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.10)" }}>
                    <FiZoomIn size={13} />
                    <Typography sx={{ ...T.supporting, color: "text.secondary" }}>Full screen</Typography>
                  </Box>
                )}

                {/* Stock overlay */}
                {isOutOfStock && (
                  <Chip label="Out of Stock" size="small"
                    sx={{ position: "absolute", top: 14, left: 14, bgcolor: DANGER, color: "#fff",
                      fontWeight: 600, ...T.badge, pointerEvents: "none", borderRadius: "8px" }} />
                )}
                {!isOutOfStock && isLowStock && (
                  <Chip label={`Only ${product.stock} left`} size="small"
                    sx={{ position: "absolute", top: 14, left: 14, bgcolor: WARNING, color: "#fff",
                      fontWeight: 600, ...T.badge, pointerEvents: "none", borderRadius: "8px" }} />
                )}

                {/* Nav arrows */}
                {images.length > 1 && (
                  <>
                    <IconButton className="gallery-arrow"
                      onClick={(e) => { e.stopPropagation(); setSelectedImageIndex((p) => (p > 0 ? p - 1 : images.length - 1)); }}
                      aria-label="Previous image" size="small"
                      sx={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%) scale(0.9)",
                        bgcolor: "rgba(255,255,255,0.95)", border: `0.5px solid ${BORDER}`,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.10)", opacity: 0, transition: "all 120ms", zIndex: 2,
                        width: { xs: 36, md: 40 }, height: { xs: 36, md: 40 }, "@media (hover: none)": { opacity: 1, transform: "translateY(-50%) scale(1)" }, "&:hover": { bgcolor: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.14)" } }}>
                      <FiChevronLeft size={17} />
                    </IconButton>
                    <IconButton className="gallery-arrow"
                      onClick={(e) => { e.stopPropagation(); setSelectedImageIndex((p) => (p < images.length - 1 ? p + 1 : 0)); }}
                      aria-label="Next image" size="small"
                      sx={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%) scale(0.9)",
                        bgcolor: "rgba(255,255,255,0.95)", border: `0.5px solid ${BORDER}`,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.10)", opacity: 0, transition: "all 120ms", zIndex: 2,
                        width: { xs: 36, md: 40 }, height: { xs: 36, md: 40 }, "@media (hover: none)": { opacity: 1, transform: "translateY(-50%) scale(1)" }, "&:hover": { bgcolor: "#fff", boxShadow: "0 4px 16px rgba(0,0,0,0.14)" } }}>
                      <FiChevronRight size={17} />
                    </IconButton>
                  </>
                )}

                {/* Dot indicators */}
                {images.length > 1 && (
                  <Stack direction="row" spacing={0.75} aria-label="Image navigation"
                    sx={{ position: "absolute", bottom: { xs: 0, md: 4 }, left: "50%", transform: "translateX(-50%)", zIndex: 2 }}>
                    {images.map((_, i) => (
                      <Box key={i} component="button"
                        onClick={(e) => { e.stopPropagation(); setSelectedImageIndex(i); }}
                        aria-label={`Image ${i + 1}`} aria-pressed={i === selectedImageIndex}
                        sx={{ height: { xs: 40, md: 28 }, minWidth: { xs: 28, md: 24 }, display: "flex", alignItems: "center", justifyContent: "center",
                          background: "none", border: "none", cursor: "pointer", p: 0 }}>
                        <Box component="span" sx={{ width: i === selectedImageIndex ? 18 : 7, height: 7,
                          borderRadius: i === selectedImageIndex ? "4px" : "50%",
                          bgcolor: i === selectedImageIndex ? PRIMARY : "rgba(0,0,0,0.28)",
                          transition: "all 120ms", display: "block" }} />
                      </Box>
                    ))}
                  </Stack>
                )}
              </Paper>

              {/* Thumbnail strip */}
              {images.length > 1 && (
                <Stack direction="row" spacing={1} ref={thumbsRef} role="list"
                  sx={{ mt: 1.5, overflowX: "auto", pb: { xs: 0.5, md: 0.25 }, px: { xs: 0.25, md: 0 }, mx: { xs: -0.25, md: 0 }, "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}>
                  {images.map((image, index) => (
                    <Paper key={index} role="listitem" component="button" data-active={index === selectedImageIndex}
                      onClick={() => setSelectedImageIndex(index)}
                      aria-label={`View image ${index + 1}`} aria-pressed={index === selectedImageIndex}
                      elevation={0}
                      sx={{
                        width: { xs: 56, md: 68 }, height: { xs: 56, md: 68 }, flexShrink: 0, borderRadius: "8px",
                        border: "2px solid",
                        borderColor: index === selectedImageIndex ? PRIMARY : "transparent",
                        bgcolor: "#fff", cursor: "pointer", p: 0.5, overflow: "hidden", outline: "none",
                        boxShadow: index === selectedImageIndex
                          ? `0 0 0 1px ${PRIMARY}`
                          : `0 0 0 1px ${BORDER}`,
                        transition: "all 120ms",
                        "&:hover": { borderColor: index === selectedImageIndex ? PRIMARY : "#bbb", transform: "translateY(-1px)" },
                      }}>
                      <Box component="img" onError={onImgError} src={image.url} alt={`${product.name} thumbnail ${index + 1}`} loading="lazy"
                        sx={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "4px" }} />
                    </Paper>
                  ))}
                </Stack>
              )}
            </Grid>

            {/* ── INFO PANEL (right ~45%, sticky) ─────────────────────────── */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Box sx={{ position: { md: "sticky" }, top: { md: "calc(var(--navbar-height, 69px) + 16px)" } }}>
                <Stack spacing={0}>

                  {/* ── GROUP 1: Identity ─────────────────────────────────── */}
                  {/* Category pills */}
                  <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75, mb: 1 }}>
                    {product.category && (
                      <Chip label={product.category} size="small"
                        component={RouterLink} to={`/products?category=${encodeURIComponent(product.category)}`} clickable
                        sx={{ bgcolor: PRIMARY_BG, color: PRIMARY, border: `1px solid rgba(210, 78, 51,0.2)`,
                          fontWeight: 500, ...T.badge, height: { xs: 32, md: 24 }, "&:hover": { bgcolor: "rgba(210, 78, 51,0.12)", color: PRIMARY_DARK } }} />
                    )}
                    {product.subCategory && (
                      <Chip label={product.subCategory} size="small"
                        component={RouterLink} to={`/products?category=${encodeURIComponent(product.category)}&subCategory=${encodeURIComponent(product.subCategory)}`} clickable
                        sx={{ bgcolor: "#fafaf9", color: "text.secondary", border: `1px solid ${BORDER}`,
                          fontWeight: 500, ...T.badge, height: { xs: 32, md: 24 }, "&:hover": { borderColor: PRIMARY, color: PRIMARY, bgcolor: PRIMARY_BG } }} />
                    )}
                    {product.isCustomizable && (
                      <Chip label="✦ Customizable" size="small"
                        sx={{ bgcolor: PRIMARY_BG, color: PRIMARY, border: `1px solid rgba(210, 78, 51,0.25)`,
                          fontWeight: 500, ...T.badge }} />
                    )}
                  </Stack>

                  {/* Product name */}
                  <Typography component="h1"
                    sx={{ fontSize: { xs: "1.375rem", md: "1.5rem" }, fontWeight: 650, color: "text.primary",
                      lineHeight: 1.25, mb: 0.75, overflowWrap: "anywhere" }}>
                    {product.name}
                  </Typography>

                  {/* Rating */}
                  {ratingStats?.reviewCount > 0 && (
                    <Stack direction="row" sx={{ alignItems: "center", gap: 0.75, mb: 1.75 }}>
                      <StarRating rating={ratingStats.averageRating} size="0.875rem" showValue />
                      <Typography sx={{ ...T.supporting, color: "text.secondary" }}>
                        · {ratingStats.reviewCount} {ratingStats.reviewCount === 1 ? "review" : "reviews"}
                      </Typography>
                    </Stack>
                  )}

                  {/* Price block */}
                  <Box sx={{ mb: 1.25 }}>
                    <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1, mb: 0.375 }}>
                      <Typography sx={{ fontSize: { xs: "1.5rem", md: "1.875rem" }, fontWeight: 750, color: PRIMARY,
                        lineHeight: 1, letterSpacing: "-0.02em" }}>
                        ₹{displayPrice.toLocaleString("en-IN")}
                      </Typography>
                      {!hasStringSizes && product.compareAtPrice > product.price && (
                        <>
                          <Typography sx={{ fontSize: "1.0625rem", fontWeight: 400, color: "#6f7169",
                            textDecoration: "line-through", lineHeight: 1 }}>
                            ₹{product.compareAtPrice.toLocaleString("en-IN")}
                          </Typography>
                          <Box sx={{ display: "inline-flex", alignItems: "center", bgcolor: DANGER,
                            color: "#fff", fontSize: { xs: "0.75rem", md: "0.72rem" }, fontWeight: 700,
                            px: 0.875, py: 0.25, borderRadius: "6px", lineHeight: 1.4 }}>
                            {Math.round((1 - product.price / product.compareAtPrice) * 100)}% OFF
                          </Box>
                        </>
                      )}
                    </Stack>
                    <Typography sx={T.supporting}>
                      No taxes added · shipping calculated at checkout
                    </Typography>
                  </Box>

                  {/* Stock badge */}
                  {product.trackInventory !== false && (
                    <Box sx={{ mb: 1.75 }}>
                      {isOutOfStock ? (
                        <Chip icon={<FiPackage size={12} />} label="Out of Stock" size="small"
                          sx={{ bgcolor: DANGER_BG, color: DANGER, fontWeight: 600, ...T.badge, borderRadius: 9999 }} />
                      ) : isLowStock ? (
                        <Chip label={`🔥 Only ${product.stock} left`} size="small"
                          sx={{ bgcolor: WARNING_BG, color: WARNING, fontWeight: 600, ...T.badge, borderRadius: 9999 }} />
                      ) : (
                        <Chip icon={<FiCheck size={12} />} label="In Stock" size="small"
                          sx={{ bgcolor: SUCCESS_BG, color: SUCCESS, height: 28, fontWeight: 600, ...T.badge, borderRadius: 9999 }} />
                      )}
                    </Box>
                  )}

                  <Divider sx={{ borderColor: BORDER, mb: 2.5 }} />

                  {/* ── GROUP 2: Description ──────────────────────────────── */}
                  <Box sx={{ mb: 1.75 }}>
                    <Typography sx={{
                      ...T.body,
                      ...(isLongDesc && !descExpanded
                        ? { display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }
                        : {}),
                    }}>
                      {product.description}
                    </Typography>
                    {isLongDesc && (
                      <Box component="button" onClick={() => setDescExpanded((v) => !v)}
                        sx={{ mt: { xs: 0.25, md: 0.75 }, background: "none", border: "none", cursor: "pointer", minHeight: { xs: 44, md: "auto" },
                          display: "inline-flex", alignItems: "center",
                          color: PRIMARY, fontSize: "0.8125rem", fontWeight: 600, p: 0, pr: { xs: 1, md: 0 },
                          "&:hover": { color: PRIMARY_DARK } }}>
                        {descExpanded ? "Show less ↑" : "Read more ↓"}
                      </Box>
                    )}
                  </Box>

                  {/* ── GROUP 3: Options (colors, customization, bulk) ────── */}

                  {/* Color selector */}
                  {product.showColorPickerToUsers && (() => {
                    const visibleColors = (product.colors || []).filter((c) => c.visibleToUsers);
                    if (!visibleColors.length) return null;
                    return (
                      <Box sx={{ mb: 2.5 }}>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.secondary" }}>
                            Colour
                          </Typography>
                          {selectedColor && (
                            <Stack direction="row" sx={{ alignItems: "center" }} spacing={0.75}>
                              <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: selectedColor.hex,
                                border: "1px solid rgba(0,0,0,0.12)", flexShrink: 0 }} />
                              <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.primary" }}>
                                {selectedColor.name}
                              </Typography>
                            </Stack>
                          )}
                        </Box>
                        <Stack direction="row" sx={{ flexWrap: "wrap", gap: { xs: 1.25, md: 1 } }}>
                          {visibleColors.map((c, i) => (
                            <Tooltip key={c._id || c.id || i} title={c.name} arrow>
                              <Box component="button" onClick={() => setSelectedColor(c)}
                                aria-label={`Select color ${c.name}`} aria-pressed={selectedColor?.hex === c.hex}
                                sx={{
                                  width: { xs: 44, md: 32 }, height: { xs: 44, md: 32 }, borderRadius: "50%", bgcolor: c.hex,
                                  border: selectedColor?.hex === c.hex ? `3px solid ${PRIMARY}` : "2px solid rgba(0,0,0,0.12)",
                                  boxShadow: selectedColor?.hex === c.hex ? `0 0 0 2px rgba(210, 78, 51,0.2)` : "0 1px 3px rgba(0,0,0,0.10)",
                                  cursor: "pointer", p: 0, flexShrink: 0, transition: "all 140ms",
                                  "&:hover": { transform: "scale(1.15)", boxShadow: "0 2px 10px rgba(0,0,0,0.2)" },
                                }} />
                            </Tooltip>
                          ))}
                        </Stack>
                        {selectedColor?.stock !== undefined && selectedColor?.stock !== "" && (
                          <Typography sx={{ mt: 0.75, fontSize: { xs: "0.8125rem", md: "0.75rem" }, color: "text.disabled" }}>
                            {Number(selectedColor.stock) > 0
                              ? `${selectedColor.stock} available` : "Out of stock in this color"}
                          </Typography>
                        )}
                      </Box>
                    );
                  })()}

                  {/* String length selector (Jasmine / Mullai string) — price updates with the choice */}
                  {hasStringSizes && (
                    <Box sx={{ mb: 2.5 }}>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                        <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.secondary" }}>
                          String Length
                        </Typography>
                        {stringEntry && (
                          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.primary" }}>
                            {stringEntry.inches}" · ₹{stringEntry.price.toLocaleString("en-IN")}
                          </Typography>
                        )}
                      </Box>
                      <Stack direction="row" sx={{ flexWrap: "wrap" }} spacing={1.5} useFlexGap role="group" aria-label="String length">
                        {[...product.stringSizes].sort((a, b) => a.inches - b.inches).map((s) => {
                          const active = selectedStringSize === s.inches;
                          return (
                            <Box
                              key={s.inches}
                              component="button"
                              type="button"
                              onClick={() => setSelectedStringSize(s.inches)}
                              aria-pressed={active}
                              aria-label={`${s.inches} inch string, ₹${s.price}`}
                              sx={{
                                minWidth: 76, height: 64, px: 1, borderRadius: "12px", cursor: "pointer",
                                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px",
                                border: `2px solid ${active ? PRIMARY : "rgba(0,0,0,0.12)"}`,
                                bgcolor: active ? PRIMARY_BG : "#fafafa",
                                boxShadow: active ? "0 0 0 3px rgba(210, 78, 51,0.15)" : "0 1px 4px rgba(0,0,0,0.07)",
                                transition: "all 150ms ease",
                                "&:hover": { borderColor: PRIMARY, bgcolor: PRIMARY_BG },
                              }}
                            >
                              <Typography sx={{ fontWeight: 800, fontSize: "1.0625rem", color: active ? PRIMARY : "text.primary", lineHeight: 1 }}>
                                {s.inches}"
                              </Typography>
                              <Typography sx={{ fontSize: { xs: "0.75rem", md: "0.7rem" }, color: active ? PRIMARY : "text.secondary", fontWeight: 600 }}>
                                ₹{s.price.toLocaleString("en-IN")}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Stack>
                    </Box>
                  )}

                  {/* Hoop size selector */}
                  {product.showHoopSizePicker && product.hoopSizes?.length > 0 && (
                    <Box sx={{ mb: 2.5 }}>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                        <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.secondary" }}>
                          Hoop Size
                        </Typography>
                        {selectedHoopSize && (
                          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: "text.primary" }}>
                            {selectedHoopSize}" inch
                          </Typography>
                        )}
                      </Box>
                      <Stack direction="row" sx={{ flexWrap: "wrap" }} spacing={1.5} useFlexGap>
                        {[...product.hoopSizes].sort((a, b) => a - b).map((size) => (
                          <Box
                            key={size}
                            component="button"
                            onClick={() => setSelectedHoopSize(size)}
                            aria-pressed={selectedHoopSize === size}
                            aria-label={`Select ${size} inch hoop`}
                            sx={{
                              width: 64, height: 64, borderRadius: "12px", cursor: "pointer",
                              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                              gap: "2px",
                              border: `2px solid ${selectedHoopSize === size ? PRIMARY : "rgba(0,0,0,0.12)"}`,
                              bgcolor: selectedHoopSize === size ? PRIMARY_BG : "#fafafa",
                              boxShadow: selectedHoopSize === size ? `0 0 0 3px rgba(210, 78, 51,0.15)` : "0 1px 4px rgba(0,0,0,0.07)",
                              transition: "all 150ms ease",
                              p: 0,
                              "&:hover": { borderColor: PRIMARY, bgcolor: PRIMARY_BG, transform: "translateY(-1px)", boxShadow: "0 4px 12px rgba(210, 78, 51,0.15)" },
                            }}
                          >
                            <Typography sx={{ fontWeight: 800, fontSize: "1.0625rem", color: selectedHoopSize === size ? PRIMARY : "text.primary", lineHeight: 1 }}>
                              {size}"
                            </Typography>
                            <Typography sx={{ fontSize: { xs: "0.75rem", md: "0.62rem" }, color: selectedHoopSize === size ? PRIMARY : "text.disabled", fontWeight: 600, letterSpacing: "0.03em" }}>
                              inch
                            </Typography>
                          </Box>
                        ))}
                      </Stack>
                    </Box>
                  )}

                  {/* Bulk discounts */}
                  {product.bulkDiscounts?.length > 0 && (
                    <Paper elevation={0} sx={{ bgcolor: "#f0fdf4", border: "0.5px solid #a7f3d0",
                      borderRadius: "12px", p: 2, mb: 2.5 }}>
                      <Stack direction="row" sx={{ alignItems: "center", mb: 1.25 }} spacing={0.75}>
                        <FiStar size={13} color="#065f46" />
                        <Typography sx={{ fontSize: "0.875rem", fontWeight: 600, color: "#065f46" }}>
                          Buy more, save more
                        </Typography>
                      </Stack>
                      <Stack divider={<Divider sx={{ borderColor: "#d1fae5" }} />}>
                        {product.bulkDiscounts.map((bd) => (
                          <Box key={bd.minQuantity}
                            sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 0.75 }}>
                            <Typography sx={T.body}>Buy {bd.minQuantity}{bd.maxQuantity ? `–${bd.maxQuantity}` : "+"} units</Typography>
                            <Chip label={`Save ${bd.discount}%`} size="small"
                              sx={{ bgcolor: "#d1fae5", color: "#059669", fontWeight: 700, ...T.badge }} />
                          </Box>
                        ))}
                      </Stack>
                    </Paper>
                  )}

                  {/* Customization textarea */}
                  {product.isCustomizable && (
                    <Paper elevation={0} sx={{ bgcolor: "#fdf8f2", border: "0.5px solid #e4dfd6",
                      borderRadius: "12px", p: { xs: 1.75, md: 2 }, mb: 2 }}>
                      <Stack direction="row" sx={{ alignItems: "flex-start", mb: 1 }} spacing={1.25}>
                        <Typography sx={{ fontSize: "1rem", color: PRIMARY, lineHeight: 1.4, flexShrink: 0 }}>✦</Typography>
                        <Box>
                          <Typography sx={{ fontSize: "0.875rem", fontWeight: 600, color: PRIMARY, mb: 0.25 }}>
                            Personalize This Item
                          </Typography>
                          <Typography sx={T.supporting}>
                            Add a name, date, or message — we'll craft it just for you.
                          </Typography>
                        </Box>
                      </Stack>
                      <TextField multiline rows={2} fullWidth
                        slotProps={{ htmlInput: { maxLength: 300 } }}
                        placeholder={`e.g. "For Priya, with love"`}
                        value={customNote} onChange={(e) => setCustomNote(e.target.value)}
                        size="small"
                        sx={{
                          "& .MuiInputBase-input": { fontSize: { xs: 16, md: "1rem" } },
                          "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#fff",
                            "& fieldset": { borderColor: "#e4dfd6" },
                            "&:hover fieldset": { borderColor: PRIMARY },
                            "&.Mui-focused fieldset": { borderColor: PRIMARY } },
                        }} />
                      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mt: 0.5 }}>
                        <Typography sx={T.supporting}>
                          Up to 300 characters — a name, date or short message.
                        </Typography>
                        <Typography sx={{ ...T.supporting, flexShrink: 0 }}>
                          {customNote.length}/300
                        </Typography>
                      </Box>
                    </Paper>
                  )}

                  <Divider sx={{ borderColor: BORDER, mb: 2.5 }} />

                  {/* ── GROUP 4: Purchase actions ─────────────────────────── */}
                  {isOutOfStock ? (
                    <Box>
                      {notifyStatus === "success" ? (
                        <Alert severity="success" icon={<FiCheck size={16} />} sx={{ borderRadius: "12px", overflowWrap: "anywhere" }}>
                          <strong>You're on the list!</strong><br />
                          We'll notify you at <strong>{notifyEmail}</strong> when this is back.
                        </Alert>
                      ) : (
                        <>
                          <Stack direction="row" sx={{ alignItems: "center", mb: 1.25 }} spacing={0.75}>
                            <FiBell size={14} />
                            <Typography sx={{ fontSize: "0.875rem", fontWeight: 600, color: "text.secondary" }}>
                              Get notified when available
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1} component="form" onSubmit={handleNotifyMe} sx={{ flexWrap: "wrap" }}>
                            <TextField type="email" placeholder="your@email.com"
                              value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)}
                              required size="small"
                              sx={{ flex: 1, minWidth: { xs: 0, sm: 180 },
                                "& .MuiInputBase-input": { fontSize: { xs: 16, md: "1rem" }, minHeight: { xs: 24, md: "auto" } },
                                "& .MuiOutlinedInput-root": { borderRadius: "10px", minHeight: { xs: 48, md: "auto" },
                                  "&.Mui-focused fieldset": { borderColor: PRIMARY } } }} />
                            <Button type="submit" variant="contained" disabled={notifyStatus === "loading"}
                              sx={{ bgcolor: PRIMARY, "&:hover": { bgcolor: PRIMARY_DARK }, borderRadius: "10px",
                                fontWeight: 600, flexShrink: 0, minHeight: { xs: 48, md: "auto" }, px: 2.5 }}>
                              {notifyStatus === "loading" ? <DotsLoader size="sm" /> : "Notify Me"}
                            </Button>
                          </Stack>
                          {notifyStatus === "error" && (
                            <Typography sx={{ fontSize: "0.8125rem", color: "error.main", mt: 0.75 }}>
                              Something went wrong. Please try again.
                            </Typography>
                          )}
                        </>
                      )}
                    </Box>
                  ) : (
                    <Stack spacing={1.25}>
                      {/* Quantity row */}
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.25 }}>
                        <Typography sx={{ fontSize: "0.875rem", fontWeight: 600, color: "text.secondary" }}>
                          Quantity
                        </Typography>
                        <Stack direction="row" sx={{ alignItems: "center", gap: 1.25 }}>
                          <QuantitySelector
                            value={quantity} onChange={setQuantity} disabled={allStockInCart}
                            max={product.trackInventory !== false ? Math.max(1, product.stock - quantityInCart) : 99} />
                          {quantityInCart > 0 && (
                            <Chip icon={<FiShoppingCart size={11} />}
                              label={`${quantityInCart} in cart`} size="small"
                              sx={{ bgcolor: PRIMARY_BG, color: PRIMARY, border: `1px solid rgba(210, 78, 51,0.18)`,
                                fontWeight: 600, flexShrink: 0, ...T.badge }} />
                          )}
                        </Stack>
                      </Box>

                      {/* Primary CTAs */}
                      <Stack direction={{ xs: "row", md: "column" }} spacing={1}>
                        <Button variant="contained" fullWidth size="large"
                          startIcon={addingToCart ? null : <FiShoppingCart size={17} />}
                          onClick={allStockInCart ? () => navigate("/checkout") : handleAddToCart} disabled={addingToCart}
                          sx={{
                            height: { xs: 48, md: 50 }, flex: { xs: 1, md: "none" }, px: { xs: 1, md: 2 }, whiteSpace: "nowrap", bgcolor: PRIMARY,
                            background: `linear-gradient(135deg, ${PRIMARY} 0%, ${PRIMARY_DARK} 100%)`,
                            "&:hover": { background: `linear-gradient(135deg, ${PRIMARY_DARK} 0%, #a63c27 100%)`,
                              transform: "translateY(-1px)", boxShadow: "0 6px 20px rgba(210, 78, 51,0.32)" },
                            boxShadow: "0 4px 14px rgba(210, 78, 51,0.22)",
                            borderRadius: "12px", fontWeight: 650, fontSize: { xs: "0.875rem", md: "0.9375rem" },
                            textTransform: "none", transition: "all 180ms",
                          }}>
                          {addingToCart ? <DotsLoader size="sm" /> : allStockInCart ? "In Cart — View Cart" : (quantityInCart > 0 ? "Add More to Cart" : "Add to Cart")}
                        </Button>
                        <Button variant="outlined" fullWidth size="large"
                          onClick={handleBuyNow} disabled={addingToCart}
                          sx={{
                            height: { xs: 48, md: 50 }, flex: { xs: 1, md: "none" }, px: { xs: 1, md: 2 }, whiteSpace: "nowrap", color: PRIMARY, borderColor: PRIMARY, borderRadius: "12px",
                            fontWeight: 650, fontSize: { xs: "0.875rem", md: "0.9375rem" }, textTransform: "none",
                            "&:hover": { bgcolor: PRIMARY_BG, borderColor: PRIMARY_DARK, transform: "translateY(-1px)" },
                            transition: "all 180ms",
                          }}>
                          Buy Now
                        </Button>
                      </Stack>

                      {/* Save + Share */}
                      <Stack direction="row" spacing={0.75}>
                        <Button variant="text" size="small" fullWidth
                          startIcon={<FiHeart size={14} style={{ fill: isWishlisted ? "currentColor" : "none" }} />}
                          onClick={handleWishlistToggle} disabled={wishlistLoading}
                          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                          sx={{
                            color: isWishlisted ? DANGER : "text.secondary", minHeight: { xs: 40, md: "auto" },
                            fontSize: "0.8125rem", fontWeight: 500, borderRadius: "8px", textTransform: "none",
                            border: `1px solid ${BORDER}`,
                            "&:hover": { bgcolor: isWishlisted ? DANGER_BG : PRIMARY_BG,
                              color: isWishlisted ? DANGER : PRIMARY, borderColor: "transparent" },
                          }}>
                          {wishlistLoading ? <DotsLoader size="sm" /> : (isWishlisted ? "Saved" : "Save")}
                        </Button>
                        <Button variant="text" size="small" fullWidth
                          startIcon={<FiShare2 size={14} />}
                          onClick={handleShare} aria-label="Share product"
                          sx={{
                            color: "text.secondary", fontSize: "0.8125rem", fontWeight: 500, minHeight: { xs: 40, md: "auto" },
                            borderRadius: "8px", textTransform: "none", border: `1px solid ${BORDER}`,
                            "&:hover": { bgcolor: PRIMARY_BG, color: PRIMARY, borderColor: "transparent" },
                          }}>
                          {linkCopied ? "Copied!" : "Share"}
                        </Button>
                      </Stack>
                    </Stack>
                  )}

                  <Box sx={{ mt: 2.5 }}>
                    <Divider sx={{ borderColor: BORDER, mb: 2.5 }} />
                  </Box>

                  {/* ── GROUP 5: Delivery + Trust ─────────────────────────── */}
                  <Stack spacing={1.5}>
                    <Paper elevation={0}
                      sx={{ border: `0.5px solid ${BORDER}`, borderRadius: "12px", p: { xs: 1.75, md: 2 }, bgcolor: "#fff" }}>
                      <DeliveryEstimator
                        productId={product._id}
                        isCustomizable={product.isCustomizable}
                        processingDaysMin={product.processingDaysMin}
                        processingDaysMax={product.processingDaysMax}
                      />
                    </Paper>

                    <TrustGrid />

                    {/* Product meta */}
                    {(product.sku || product.category) && (
                      <Stack direction="row" sx={{ flexWrap: "wrap", gap: { xs: 1.5, md: 2 }, pt: 0.5, "& > *": { overflowWrap: "anywhere" } }}>
                        {product.sku && (
                          <Typography sx={T.supporting}>
                            <Box component="span" sx={{ fontWeight: 600, color: "text.secondary" }}>SKU:</Box>{" "}{product.sku}
                          </Typography>
                        )}
                        {product.category && (
                          <Typography sx={T.supporting}>
                            <Box component="span" sx={{ fontWeight: 600, color: "text.secondary" }}>Category:</Box>{" "}{product.category}
                          </Typography>
                        )}
                      </Stack>
                    )}
                  </Stack>

                </Stack>
              </Box>
            </Grid>
          </Grid>

          {/* ══ QUICK ANSWERS (AEO): visible text that matches the FAQPage markup ══ */}
          {productFaq.length > 0 && (
            <Paper elevation={0} component="section" aria-labelledby="pdp-quick-answers"
              sx={{ mt: { xs: 3, md: 6 }, p: { xs: 2, md: 3.5 }, borderRadius: "12px", border: `0.5px solid ${BORDER}`, bgcolor: "#fff" }}>
              <Typography id="pdp-quick-answers" component="h2" sx={{ fontSize: { xs: "1.125rem", md: "1.125rem" }, fontWeight: 700, mb: 1, overflowWrap: "anywhere" }}>
                Quick answers about {product.name}
              </Typography>
              {productFaq.map((f) => (
                <Box key={f.q} sx={{ py: 1.25, borderTop: `1px solid ${BORDER}`, "&:first-of-type": { borderTop: "none" } }}>
                  <Typography component="h3" sx={{ fontSize: { xs: "0.9375rem", md: "0.9375rem" }, fontWeight: 650 }}>{f.q}</Typography>
                  <Typography sx={{ fontSize: "0.875rem", color: "#46473f", lineHeight: 1.55, mt: 0.25 }}>{f.a}</Typography>
                </Box>
              ))}
            </Paper>
          )}

          {/* ══ REVIEWS + Q&A ════════════════════════════════════════════════ */}
          <Paper elevation={0}
            sx={{ mt: { xs: 3, md: 6 }, borderRadius: "12px", border: `0.5px solid ${BORDER}`, bgcolor: "#fff", overflow: "hidden" }}>

            {/* Tab header */}
            <Box sx={{
              px: { xs: 2, md: 3 }, pt: { xs: 2, md: 3 }, pb: 0,
              display: "flex", alignItems: "flex-end", justifyContent: "space-between",
              borderBottom: `1px solid ${BORDER}`,
            }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} aria-label="Product details tabs"
                sx={{
                  minHeight: { xs: 48, md: 44 }, maxWidth: "100%",
                  "& .MuiTabs-scroller": { overflowX: "auto !important", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } },
                  "& .MuiTab-root": {
                    ...T.label, textTransform: "uppercase", minHeight: { xs: 48, md: 44 }, py: 1.25, px: 0, mr: { xs: 2.5, md: 3 }, whiteSpace: "nowrap",
                    color: "text.secondary", minWidth: "unset",
                    "&.Mui-selected": { color: PRIMARY },
                  },
                  "& .MuiTabs-indicator": { bgcolor: PRIMARY, height: 2 },
                }}>
                <Tab
                  label={`Reviews${ratingStats?.reviewCount ? ` (${ratingStats.reviewCount})` : ""}`}
                  id="pdp-tab-0" aria-controls="pdp-tabpanel-0" />
                <Tab label="Questions & Answers" id="pdp-tab-1" aria-controls="pdp-tabpanel-1" />
              </Tabs>
            </Box>

            <Box sx={{ p: { xs: 2, md: 3.5 } }}>
              <TabPanel value={activeTab} index={0}>
                <Suspense fallback={<PageLoader variant="card" label="Loading reviews…" />}>
                  <ReviewList productId={id} productName={product.name} />
                </Suspense>
              </TabPanel>

              <TabPanel value={activeTab} index={1}>
                <Box ref={qnaRef}>
                  {qnaInView && (
                    <Suspense fallback={<PageLoader variant="card" label="Loading Q&A…" />}>
                      <ProductQnA productId={id} isAuthenticated={isAuthenticated} userName={userName} />
                    </Suspense>
                  )}
                </Box>
              </TabPanel>
            </Box>
          </Paper>

          {/* ══ RECOMMENDATIONS ══════════════════════════════════════════════ */}
          <Box sx={{ mt: { xs: 4, md: 5 } }} ref={recoRef} aria-label="You may also like">
            {recoInView && (
              <Suspense fallback={<PageLoader variant="card" label="Loading recommendations…" />}>
                <ProductRecommendations productId={id} currentProductCategory={product.category} />
              </Suspense>
            )}
          </Box>

        </Container>
      </Box>

      {/* ── Sticky mobile CTA bar ──────────────────────────────────────────── */}
      {!isOutOfStock && (
        <Paper elevation={0} aria-label="Quick add to cart"
          sx={{
            position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 200,
            display: { xs: "flex", md: "none" },
            alignItems: "center", gap: 1, px: 1.5, py: 1,
            pb: "calc(10px + env(safe-area-inset-bottom))",
            bgcolor: "rgba(255,255,255,0.97)", backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            boxShadow: "0 -1px 0 rgba(0,0,0,0.06), 0 -8px 24px rgba(0,0,0,0.07)",
            borderTop: `1px solid ${BORDER}`,
          }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", flex: 1, minWidth: 0 }}>
            {images[0]?.url && (
              <Box component="img" onError={onImgError} src={images[0].url} alt={product.name}
                sx={{ width: 44, height: 44, objectFit: "contain", borderRadius: "8px",
                  border: `0.5px solid ${BORDER}`, bgcolor: "#fff", flexShrink: 0, p: 0.4 }} />
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ display: { xs: "none", sm: "block" }, fontSize: "0.8125rem", fontWeight: 500, color: "text.primary",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {product.name}
              </Typography>
              <Typography sx={{ fontSize: "1.0625rem", fontWeight: 700, color: PRIMARY, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>
                ₹{displayPrice.toLocaleString("en-IN")}
              </Typography>
            </Box>
          </Stack>
          {!allStockInCart && (
            <Button variant="outlined" size="medium"
              onClick={handleBuyNow} disabled={addingToCart}
              sx={{
                borderColor: PRIMARY, color: PRIMARY, bgcolor: "#fff",
                borderRadius: "10px", fontWeight: 700, fontSize: "0.875rem",
                flexShrink: 0, minHeight: 44, px: 1.25, whiteSpace: "nowrap",
              }}>
              Buy Now
            </Button>
          )}
          <Button variant="contained" size="medium"
            startIcon={addingToCart ? null : <FiShoppingCart size={15} />}
            onClick={allStockInCart ? () => navigate("/checkout") : handleAddToCart} disabled={addingToCart}
            sx={{
              bgcolor: PRIMARY,
              background: `linear-gradient(135deg, ${PRIMARY} 0%, ${PRIMARY_DARK} 100%)`,
              "&:hover": { background: `linear-gradient(135deg, ${PRIMARY_DARK} 0%, #a63c27 100%)` },
              borderRadius: "10px", fontWeight: 600, fontSize: "0.875rem",
              flexShrink: 0, minHeight: 44, px: 1.25, whiteSpace: "nowrap",
            }}>
            {addingToCart ? <DotsLoader size="sm" /> : allStockInCart ? "View Cart" : (quantityInCart > 0 ? `Add More (${quantityInCart})` : "Add to Cart")}
          </Button>
        </Paper>
      )}

      {/* ── Image modal ─────────────────────────────────────────────────────── */}
      {showImageModal && images.length > 0 && (
        <Suspense fallback={null}>
          <ImageCarouselModal
            show={showImageModal} onHide={() => setShowImageModal(false)}
            images={images} productName={product.name} initialIndex={selectedImageIndex} />
        </Suspense>
      )}
    </>
  );
};

export default ProductDetail;
