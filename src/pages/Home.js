import { useEffect, useState, useMemo, useCallback, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import Header from "../components/Header";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import { useGetProductsQuery, useGetPopularProductsQuery } from "../services/productsApi";
import { useGetPublicStatsQuery } from "../services/statsApi";
import {
  buildTrustStats,
  ratingChipText,
  marqueeRatingText,
  browseStepText,
} from "../utils/publicStats";
import useWishlist from "../hooks/useWishlist";
import { ToastContext } from "../context/ToastContext";
import { buildCloudinaryUrl, cloudinarySrcSet } from "../utils/cloudinary";
import { PLACEHOLDER_SRC, onImgError } from "../utils/imageFallback";
import { optimisticAddToCart } from "../features/cartSlice";
import { productPath } from "../utils/productLink";
import { Suspense } from "react";
import { lazyWithRetry as lazy } from "../utils/lazyWithRetry";
// Below-fold sections: lazy so their JS/CSS stay out of first load.
const InstagramFeed = lazy(() => import("../components/home/InstagramFeed"));
const RecentlyViewed = lazy(() => import("../components/RecentlyViewed"));
import PullToRefreshIndicator from "../components/PullToRefreshIndicator";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { getUpcomingFestival, getNewYearBanner } from "../utils/festivals";
import NewYearBanner from "../components/home/NewYearBanner";
import { categoryPath } from "../utils/categorySlug";
import { useNewsletterSignup } from "../hooks/useNewsletterSignup";
import { asArray } from "../utils/queryData";
import { STORE_FAQS, CUSTOM_ORDER_HOWTO } from "../utils/storeFaq";
import { faqJsonLd } from "../utils/productFaq";
import {
  FiShoppingCart,
  FiHeart,
  FiStar,
  FiTruck,
  FiRefreshCw,
  FiLock,
  FiAward,
  FiArrowRight,
  FiCheck,
  FiPackage,
  FiGift,
  FiSmartphone,
} from "react-icons/fi";
import "../styles/ember.css";
import "./home.css";

/* ─── Static content ───────────────────────────────────────────────────── */
const OCCASIONS = [
  { emoji: "🎂", label: "Birthday",    query: "Birthday" },
  { emoji: "💕", label: "Anniversary", query: "Anniversary" },
  { emoji: "💍", label: "Wedding",     query: "Wedding" },
  { emoji: "🪔", label: "Diwali",      query: "Diwali" },
  { emoji: "💼", label: "Corporate",   query: "Corporate" },
  { emoji: "🍼", label: "Baby Shower", query: "Baby" },
];

const TRUST_ITEMS = [
  { Icon: FiTruck,     title: "Pan-India Delivery", desc: "Delivered across India — you only pay shipping based on distance." },
  { Icon: FiRefreshCw, title: "Easy Returns",   desc: "7-day hassle-free returns if something isn't right." },
  { Icon: FiLock,      title: "Secure Payment", desc: "100% encrypted checkout powered by Razorpay." },
  { Icon: FiAward,     title: "Handcrafted",    desc: "Every piece is made by hand, with love and care." },
];

const PROCESS_STEPS = [
  { Icon: FiPackage,    step: "01", title: "Browse & Discover",  desc: null }, // desc comes from real stats (browseStepText)
  { Icon: FiGift,       step: "02", title: "Personalize It",     desc: "Add names, dates, or a heartfelt message. Make every gift uniquely yours." },
  { Icon: FiSmartphone, step: "03", title: "Delivered with Love", desc: "Crafted just for you and shipped in premium packaging to your doorstep." },
];

const STORY_POINTS = [
  { icon: "🌿", text: "Sustainably sourced materials" },
  { icon: "✋", text: "Every piece individually handcrafted" },
  { icon: "📦", text: "Premium gifting-ready packaging" },
];

const MARQUEE_ITEMS = [
  "✋ 100% Handcrafted",
  "🇮🇳 Pan-India Delivery",
  // "⭐ x.x/5 Average Rating" is inserted here at render time, only when
  // the stats API reports a real rating.
  "🎁 Personalization Available",
  "📦 Gift-Ready Packaging",
  "🔄 7-Day Easy Returns",
  "💳 Secure Payment",
];

const EMPTY_LIST = []; // stable reference so memoised sections don't re-run while loading

/* ─── Hooks ────────────────────────────────────────────────────────────── */
function useInView(threshold = 0.15) {
  // Callback ref: some targets (the stats grid) only mount once their
  // data arrives, so the observer must attach whenever the node appears.
  const [el, setEl] = useState(null);
  const ref = useCallback((node) => setEl(node), []);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!el || inView) return;
    // Browsers without IntersectionObserver just show everything
    if (typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [el, inView, threshold]);
  return [ref, inView];
}

function useCountUp(target, start, duration = 1800) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime = null;
    let raf;
    const step = (ts) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(parseFloat((eased * target).toFixed(target < 10 ? 1 : 0)));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, start]);
  return count;
}

/* ─── Small building blocks ────────────────────────────────────────────── */
/** Fades + slides its children in once, when they scroll into view. */
function Reveal({ children, delay = 0, className = "", as: Tag = "div", ...rest }) {
  const [ref, inView] = useInView(0.12);
  return (
    <Tag
      ref={ref}
      className={`hm-reveal ${inView ? "is-visible" : ""} ${className}`.trim()}
      style={{ "--d": `${delay}s` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function SectionHead({ eyebrow, title, sub, teal = false, action }) {
  return (
    <Reveal className={`hm-head ${action ? "hm-head--row" : ""}`}>
      <div>
        <span className={`hm-eyebrow ${teal ? "hm-eyebrow--teal" : ""}`}>{eyebrow}</span>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </Reveal>
  );
}

function Stars({ count, total }) {
  return (
    <div className="hm-stars" role="img" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <FiStar key={i} className={i < count ? "on" : "off"} />
      ))}
      {total != null && <span>({total})</span>}
    </div>
  );
}

function Stat({ value, decimals = 0, suffix, label, icon, animate }) {
  const count = useCountUp(value, animate);
  return (
    <div className="hm-stat">
      <div className="hm-stat-icon" aria-hidden="true">{icon}</div>
      <div className="hm-stat-num">
        {decimals ? count.toFixed(decimals) : count.toLocaleString("en-IN")}{suffix}
      </div>
      <div className="hm-stat-lbl">{label}</div>
    </div>
  );
}

/* ─── Product card ─────────────────────────────────────────────────────── */
function ProductCard({ product, delay = 0 }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const { isWishlisted, toggle: toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(product._id);
  const toast = useContext(ToastContext);

  const imgSrc =
    buildCloudinaryUrl(product.images?.[0]?.url || product.image?.url || product.image, 400) ||
    PLACEHOLDER_SRC;

  const isOutOfStock = product.trackInventory && product.stock === 0;
  const isLowStock = product.trackInventory && product.stock > 0 && product.stock <= (product.lowStockThreshold || 5);
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;

  // Products that need a choice (size / colour / personalisation) go to the detail page
  const needsOptions =
    (product.showHoopSizePicker && product.hoopSizes?.length > 0) ||
    (product.showStringSizePicker && product.stringSizes?.length > 0) ||
    (product.showColorPickerToUsers && (product.colors || []).some((c) => c.visibleToUsers)) ||
    product.isCustomizable;
  const detailPath = productPath(product);

  const handleAdd = useCallback(
    async (e) => {
      e.stopPropagation();
      if (isOutOfStock || adding) return;
      if (needsOptions) { navigate(detailPath); return; }
      setAdding(true);
      await dispatch(optimisticAddToCart({ product, quantity: 1 }));
      import("../native/native").then((m) => m.hapticTap()).catch(() => {});
      setAdding(false);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    },
    [dispatch, navigate, product, isOutOfStock, adding, needsOptions, detailPath],
  );

  const handleHeart = async (e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      const { added } = await toggleWishlist(product);
      toast?.addSuccess(added ? "Added to wishlist" : "Removed from wishlist", "Wishlist");
    } catch (err) {
      toast?.addError(err?.message || "Could not update wishlist. Try again.", "Wishlist");
    }
  };

  return (
    <Reveal as="article" delay={delay} className="hm-pcard" onClick={() => navigate(detailPath)}>
      <div className="hm-pmedia">
        <img src={imgSrc} srcSet={cloudinarySrcSet(product.images?.[0]?.url || product.image?.url || product.image, [240, 320, 400])} sizes="(max-width: 600px) 45vw, 280px" width="400" height="400" alt={product.name} loading="lazy" decoding="async" onError={onImgError} />

        <div className="hm-badges">
          {discountPct > 0 && <span className="hm-badge">{discountPct}% OFF</span>}
          {product.isCustomizable && <span className="hm-badge hm-badge--teal">✦ Custom</span>}
          {isLowStock && <span className="hm-badge hm-badge--warn">Only {product.stock} left</span>}
        </div>

        <button
          type="button"
          className={`hm-heart ${wishlisted ? "is-on" : ""}`}
          onClick={handleHeart}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wishlisted}
        >
          <FiHeart size={16} />
        </button>

        {isOutOfStock && <div className="hm-soldout">Sold out</div>}
      </div>

      <div className="hm-pbody">
        {product.category && <span className="hm-pcat">{product.category}</span>}
        <Link to={detailPath} className="hm-ptitle" onClick={(e) => e.stopPropagation()}>
          {product.name}
        </Link>
        {product.averageRating > 0 && <Stars count={Math.round(product.averageRating)} total={product.ratingCount || 0} />}

        <div className="hm-pfoot">
          <span className="hm-price">
            ₹{product.price?.toLocaleString("en-IN")}
            {discountPct > 0 && <small>₹{product.compareAtPrice?.toLocaleString("en-IN")}</small>}
          </span>
          <button
            type="button"
            className={`hm-add ${added ? "is-done" : ""}`}
            onClick={handleAdd}
            disabled={isOutOfStock || adding}
          >
            {added ? <FiCheck size={14} /> : <FiShoppingCart size={14} />}
            {added ? "Added" : adding ? "Adding…" : needsOptions ? "Customise" : "Add"}
          </button>
        </div>
      </div>
    </Reveal>
  );
}

function ProductSkeletons({ count = 8 }) {
  return (
    <div className="hm-products" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="hm-skel">
          <div className="hm-skel-img" />
          <div className="hm-skel-body">
            <div className="hm-skel-line" style={{ width: "35%" }} />
            <div className="hm-skel-line" style={{ width: "85%" }} />
            <div className="hm-skel-line" style={{ width: "50%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────────────────────── */
export default function Home() {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const { data: productsPage, isLoading: loading, refetch: refetchProducts } = useGetProductsQuery(undefined, { refetchOnFocus: true });
  const products = Array.isArray(productsPage?.products) ? productsPage.products : EMPTY_LIST;
  const { data: popularData, refetch: refetchPopular } = useGetPopularProductsQuery({ limit: 4 });
  // Real counts/ratings/testimonials — anything the API doesn't report
  // (missing/zero/null) is hidden, never replaced with an invented number.
  const { data: publicStats, refetch: refetchStats } = useGetPublicStatsQuery();
  const trustStats = buildTrustStats(publicStats);
  const testimonials = asArray(publicStats?.testimonials);
  const ratingChip = ratingChipText(publicStats);
  const marqueeItems = useMemo(() => {
    const rating = marqueeRatingText(publicStats);
    return rating ? [...MARQUEE_ITEMS.slice(0, 2), rating, ...MARQUEE_ITEMS.slice(2)] : MARQUEE_ITEMS;
  }, [publicStats]);
  const popular = asArray(popularData).slice(0, 4);

  const [statsRef, statsInView] = useInView(0.3);
  const newsletter = useNewsletterSignup("home");

  // One pass over the catalogue: first image + product count per category
  const categories = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (!p.category) continue;
      const entry = map.get(p.category);
      if (entry) entry.count += 1;
      else map.set(p.category, { name: p.category, img: p.images?.[0]?.url || p.image?.url || p.image, count: 1 });
    }
    return [...map.values()].slice(0, 6);
  }, [products]);

  const featured = useMemo(() => {
    const rated = products
      .filter((p) => p.averageRating > 0 && p.stock !== 0)
      .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount);
    return (rated.length ? rated : products).slice(0, 8);
  }, [products]);

  // Hero collage: a random set of four picked by an inline script in index.html (window.__HERO__), so the
  // first image is preloaded before this bundle or the products API respond. If that script
  // didn't run, fall back to the top-rated products from the catalogue.
  const [heroPicks] = useState(() => (typeof window !== "undefined" && window.__HERO__) || null);
  const collage = useMemo(() => {
    if (heroPicks?.length) return heroPicks;
    return featured
      .filter((p) => p.images?.[0]?.url || p.image?.url || p.image)
      .slice(0, 4)
      .map((p) => ({
        name: p.name,
        src: buildCloudinaryUrl(p.images?.[0]?.url || p.image?.url || p.image, 400),
      }));
  }, [heroPicks, featured]);

  const festival = getNewYearBanner() ? null : getUpcomingFestival();
  const goShop = (query = "") => navigate(`/products${query}`);

  // Mobile pull-to-refresh: refetch the real home queries.
  const ptr = usePullToRefresh(async () => {
    await Promise.allSettled([refetchProducts(), refetchPopular(), refetchStats()]);
  });

  return (
    <>
      <SEOHead
        title={SEO_CONFIG.DEFAULT_TITLE}
        description={SEO_CONFIG.DEFAULT_DESCRIPTION}
        url={SEO_CONFIG.SITE_URL}
        canonical={SEO_CONFIG.SITE_URL}
        type="website"
        image={SEO_CONFIG.DEFAULT_IMAGE}
        additionalStructuredData={[faqJsonLd(STORE_FAQS), CUSTOM_ORDER_HOWTO]}
      />
      <div className="App hm">
        <Header />
        <PullToRefreshIndicator offset={ptr.offset} refreshing={ptr.refreshing} progress={ptr.progress} />

        {/* ══ NEW YEAR BANNER (27 Dec – 7 Jan, auto-expires) ═══════════ */}
        <NewYearBanner />

        {/* ══ FESTIVAL BANNER ═════════════════════════════════════════════ */}
        {festival && (
          <div className="hm-festival" role="banner">
            <span className="hm-festival-emoji" aria-hidden="true">{festival.emoji}</span>
            <span>
              <strong>
                {festival.days === 0 ? "Today is" : festival.days === 1 ? "Tomorrow is" : festival.days <= 7 ? `${festival.days} days to` : "Coming up —"}{" "}
                {festival.name}
              </strong>
              {" · "}Find the perfect handcrafted gift
            </span>
            <button
              type="button"
              className="hm-btn hm-btn--primary hm-btn--sm"
              onClick={() => goShop(`?q=${encodeURIComponent(festival.query)}`)}
            >
              Shop Gifts <FiArrowRight size={13} />
            </button>
          </div>
        )}

        <main id="main-content" tabIndex={-1}>
          {/* ══ HERO ═══════════════════════════════════════════════════════ */}
          <section className="hm-hero" aria-label="Hero">
            <div className="hm-hero-grid" aria-hidden="true" />
            <div className="hm-orb hm-orb--1" aria-hidden="true" />
            <div className="hm-orb hm-orb--2" aria-hidden="true" />

            <div className="hm-container hm-hero-inner">
              <div>
                <span className="hm-eyebrow">Handmade with love in India</span>
                <h1>
                  Gifts that carry <span className="hm-grad-text hm-nowrap">a lifetime</span> of memories
                </h1>
                <p className="hm-hero-sub">
                  Personalized resin art, custom jewelry, embroidery hoops &amp; thoughtful gifting hampers — each
                  piece crafted by hand and delivered with care.
                </p>
                <div className="hm-hero-cta">
                  <button type="button" className="hm-btn hm-btn--primary hm-btn--lg" onClick={() => goShop()}>
                    <FiGift /> Explore Collection
                  </button>
                  <button
                    type="button"
                    className="hm-btn hm-btn--ghost hm-btn--lg"
                    onClick={() => goShop("?customizable=true")}
                  >
                    Personalize a Gift <FiArrowRight />
                  </button>
                </div>
                {trustStats.length > 0 && (
                  <div className="hm-hero-stats">
                    {trustStats.map((s) => (
                      <div className="hm-hero-stat" key={s.key}><div className="num">{s.display}</div><div className="lbl">{s.label}</div></div>
                    ))}
                  </div>
                )}
              </div>

              <div className="hm-collage" aria-hidden={collage.length === 0}>
                <div className="hm-frame">
                  {[0, 1, 2, 3].map((i) => {
                    const p = collage[i];
                    const src = p?.src;
                    return (
                      <div key={i} className={`hm-frame-tile ${src ? "" : "hm-frame-tile--empty"}`}>
                        {src ? (
                          <>
                            <img src={src} srcSet={src.includes("w_400") ? `${src.replace("w_400", "w_280")} 280w, ${src} 400w` : undefined} sizes="(max-width: 600px) 45vw, 320px" width="400" height="424" alt={p.name} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} decoding="async" onError={onImgError} />
                            <span className="hm-frame-tag">{p.name}</span>
                          </>
                        ) : (
                          <span aria-hidden="true">{["🎨", "💍", "🎁", "✨"][i]}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {ratingChip && <div className="hm-chip hm-chip--a"><span className="mini">⭐</span>{ratingChip}</div>}
                <div className="hm-chip hm-chip--teal hm-chip--b"><span className="mini">🚚</span>Delivered across India</div>
                <div className="hm-chip hm-chip--c"><span className="mini">✋</span>100% handmade</div>
              </div>
            </div>
          </section>

          {/* ══ MARQUEE ════════════════════════════════════════════════════ */}
          <div className="hm-marquee-wrap" aria-label="Store highlights">
            <div className="hm-marquee">
              <div className="hm-marquee-track">
                {[0, 1].map((g) => (
                  <div className="hm-marquee-group" key={g} aria-hidden={g === 1}>
                    {marqueeItems.map((t) => <span key={`${g}-${t}`}>{t}</span>)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ══ SHOP BY CATEGORY ═══════════════════════════════════════════ */}
          {categories.length > 0 && (
            <section className="hm-section">
              <div className="hm-container">
                <SectionHead
                  eyebrow="Explore our collections"
                  title="Shop by category"
                  action={
                    <Link to="/products" className="hm-link">View all products <FiArrowRight size={15} /></Link>
                  }
                />
                <div className="hm-cats">
                  {categories.map((cat, i) => {
                    const src = cat.img && buildCloudinaryUrl(cat.img, 400);
                    return (
                      <Reveal
                        key={cat.name}
                        as="button"
                        type="button"
                        delay={i * 0.06}
                        className={`hm-cat ${src ? "" : "hm-cat--plain"}`}
                        onClick={() => navigate(categoryPath(cat.name))}
                        aria-label={`Shop ${cat.name}`}
                      >
                        {src ? <img src={src} width="400" height="300" alt={cat.name} loading="lazy" decoding="async" onError={onImgError} /> : <span aria-hidden="true">🎨</span>}
                        <span className="hm-cat-body">
                          <span>
                            <span className="hm-cat-name" style={{ display: "block" }}>{cat.name}</span>
                            <span className="hm-cat-count" style={{ display: "block" }}>
                              {cat.count} {cat.count === 1 ? "product" : "products"}
                            </span>
                          </span>
                          <span className="hm-cat-arrow"><FiArrowRight size={16} /></span>
                        </span>
                      </Reveal>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Recently viewed (mobile only, real validated products) */}
          <Suspense fallback={null}><RecentlyViewed /></Suspense>

          {/* ══ BESTSELLERS ════════════════════════════════════════════════ */}
          <section className="hm-section hm-section--alt">
            <div className="hm-container">
              <SectionHead
                eyebrow="Customer favourites"
                title="Our bestsellers"
                sub="The pieces our customers keep coming back for."
                action={<Link to="/products" className="hm-link">Shop everything <FiArrowRight size={15} /></Link>}
              />
              {loading ? (
                <ProductSkeletons />
              ) : featured.length > 0 ? (
                <div className="hm-products">
                  {featured.map((p, i) => <ProductCard key={p._id} product={p} delay={(i % 4) * 0.07} />)}
                </div>
              ) : (
                <Reveal className="hm-card" style={{ textAlign: "center", maxWidth: 520, margin: "0 auto" }}>
                  <h3>New pieces landing soon</h3>
                  <p style={{ marginBottom: 20 }}>Our artisans are busy crafting. Check back shortly.</p>
                  <button type="button" className="hm-btn hm-btn--primary" onClick={() => goShop()}>Browse the shop</button>
                </Reveal>
              )}
            </div>
          </section>

          {/* ══ SHOP BY OCCASION ═══════════════════════════════════════════ */}
          <section className="hm-section">
            <div className="hm-container">
              <SectionHead
                eyebrow="Find the perfect gift"
                title="Shop by occasion"
                sub="Whatever you're celebrating, there's a handmade piece for it."
                teal
              />
              <div className="hm-occs">
                {OCCASIONS.map((o, i) => (
                  <Reveal
                    key={o.label}
                    as="button"
                    type="button"
                    delay={i * 0.05}
                    className="hm-occ"
                    onClick={() => goShop(`?q=${encodeURIComponent(o.query)}`)}
                  >
                    <span className="hm-occ-emoji" aria-hidden="true">{o.emoji}</span>
                    {o.label}
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ══ CURRENTLY POPULAR (only when the API has data) ═════════════ */}
          {popular.length > 0 && (
            <section className="hm-section hm-section--alt">
              <div className="hm-container">
                <SectionHead
                  eyebrow="Flying off the shelves"
                  title="Currently popular"
                  action={<Link to="/products" className="hm-link">View all <FiArrowRight size={15} /></Link>}
                />
                <div className="hm-products">
                  {popular.map((p, i) => <ProductCard key={p._id} product={p} delay={i * 0.07} />)}
                </div>
              </div>
            </section>
          )}

          {/* ══ WHY US ═════════════════════════════════════════════════════ */}
          <section className="hm-section">
            <div className="hm-container">
              <SectionHead
                eyebrow="Why shop with us"
                title="Made with care, delivered with confidence"
                sub="From the first click to your doorstep, we keep it simple and trustworthy."
              />
              <div className="hm-features">
                {TRUST_ITEMS.map(({ Icon, title, desc }, i) => (
                  <Reveal key={title} delay={i * 0.07} className="hm-card hm-card--hover">
                    <div className={`hm-icon ${i % 2 ? "hm-icon--teal" : ""}`}><Icon /></div>
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ══ HOW IT WORKS ═══════════════════════════════════════════════ */}
          <section className="hm-section hm-section--alt">
            <div className="hm-container">
              <SectionHead eyebrow="Simple & joyful" title="How it works" sub="Three easy steps from idea to unboxing." teal />
              <div className="hm-steps">
                {PROCESS_STEPS.map(({ Icon, step, title, desc }, i) => { const stepDesc = desc ?? browseStepText(publicStats); return (
                  <Reveal key={step} delay={i * 0.08} className="hm-card hm-card--hover">
                    <div className="hm-step-num">STEP {step}</div>
                    <div className={`hm-icon ${i === 1 ? "hm-icon--teal" : ""}`}><Icon /></div>
                    <h3>{title}</h3>
                    <p>{stepDesc}</p>
                  </Reveal>
                ); })}
              </div>
            </div>
          </section>

          {/* ══ OUR STORY + STATS ══════════════════════════════════════════ */}
          <section className="hm-section">
            <div className="hm-container">
              <Reveal className="hm-panel">
                <div>
                  <span className="hm-eyebrow">Our story</span>
                  <h2>Crafted with love, made to last forever</h2>
                  <p>
                    Every product at InfinityCraftSpace begins as an idea — then becomes something you can hold, feel,
                    and treasure. Our artisans pour hours of skill and heart into each piece, ensuring it carries
                    emotions that mass-produced items never can.
                  </p>
                  <p>
                    From a personalized resin coaster for your best friend's kitchen, to a hand-embroidered hoop
                    commemorating your wedding date — we believe gifts should tell stories, not just fill boxes.
                  </p>
                  <ul className="hm-checks">
                    {STORY_POINTS.map((pt) => (
                      <li key={pt.text}><span aria-hidden="true">{pt.icon}</span>{pt.text}</li>
                    ))}
                  </ul>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    <button type="button" className="hm-btn hm-btn--primary" onClick={() => goShop()}>
                      Discover our craft <FiArrowRight />
                    </button>
                    <Link to="/blog" className="hm-btn hm-btn--ghost">
                      Read our stories <FiArrowRight />
                    </Link>
                  </div>
                </div>
                {trustStats.length > 0 && (
                  <div className="hm-stats" ref={statsRef}>
                    {trustStats.map((s) => <Stat key={s.key} {...s} animate={statsInView} />)}
                  </div>
                )}
              </Reveal>
            </div>
          </section>

          {/* ══ TESTIMONIALS (real reviews only; hidden when none) ═══════ */}
          {testimonials.length > 0 && (
          <section className="hm-section hm-section--alt">
            <div className="hm-container">
              <SectionHead eyebrow="Real stories, real love" title="What our customers say" />
              {/* The row animates in once as a whole — cards inside a horizontal scroller can sit
                  off-screen, so per-card scroll reveals would leave them hidden until scrolled. */}
              <Reveal className="hm-reviews" tabIndex={0} aria-label="Customer reviews">
                {testimonials.map((t, i) => (
                  <figure key={`${t.name}-${i}`} className="hm-card hm-review" style={{ margin: 0 }}>
                    <Stars count={Math.round(t.rating)} />
                    <blockquote>“{t.text}”</blockquote>
                    <figcaption className="hm-review-who">
                      <span className="hm-avatar" aria-hidden="true">{t.name[0]}</span>
                      <span>
                        <span className="hm-review-name" style={{ display: "block" }}>{t.name}</span>
                        {t.productName && <span className="hm-review-loc">{t.productName}</span>}
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </Reveal>
            </div>
          </section>
          )}

          {/* ══ INSTAGRAM — curated feed with "shop the look" tags (renders nothing until posts are added) */}
          <Suspense fallback={null}><InstagramFeed /></Suspense>

          {/* ══ FAQ — answer-first, same Q&A as FAQPage JSON-LD + llms.txt ══ */}
          <section className="hm-section hm-section--alt" aria-label="Frequently asked questions">
            <div className="hm-container">
              <SectionHead
                eyebrow="Good to know"
                title="Frequently asked questions"
                sub="Shipping, returns, guest checkout and personalisation — answered up front."
              />
              <div className="hm-faqs">
                {STORE_FAQS.map((faq) => (
                  <details key={faq.q} className="hm-faq">
                    <summary>{faq.q}</summary>
                    <p>{faq.a}</p>
                  </details>
                ))}
              </div>
              <p className="hm-faq-more">
                Still need help? <Link to="/contact-us" className="hm-link">Contact us</Link>
                {" · "}
                <Link to="/return-policy" className="hm-link">Return policy</Link>
              </p>
            </div>
          </section>

          {/* ══ CTA ════════════════════════════════════════════════════════ */}
          <section className="hm-section">
            <div className="hm-container">
              <Reveal className="hm-cta">
                <div className="hm-cta-ring" aria-hidden="true" />
                <span className="hm-eyebrow">Join the community</span>
                <h2>Be part of our handcrafted gifting community</h2>
                <p>Get early access to new collections, festive launches and subscriber-only offers.</p>

                <form className="hm-form" onSubmit={newsletter.submit} noValidate>
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    aria-label="Email address"
                    autoComplete="email"
                    value={newsletter.email}
                    onChange={newsletter.onChange}
                    disabled={newsletter.loading}
                    aria-invalid={newsletter.status === "error"}
                  />
                  <button type="submit" className="hm-btn hm-btn--primary" disabled={newsletter.loading}>
                    {newsletter.loading ? "Subscribing…" : "Get updates"}
                  </button>
                </form>
                <p
                  className={`hm-note ${newsletter.status === "success" ? "hm-note--ok" : ""} ${newsletter.status === "error" ? "hm-note--err" : ""}`}
                  role="status"
                  aria-live="polite"
                >
                  {newsletter.message || "No spam — unsubscribe any time."}
                </p>

                {!user && (
                  <>
                    <div className="hm-divider">or</div>
                    <div className="hm-cta-actions">
                      <button type="button" className="hm-btn hm-btn--teal hm-btn--lg" onClick={() => navigate("/register")}>
                        Create free account
                      </button>
                      <button type="button" className="hm-btn hm-btn--ghost hm-btn--lg" onClick={() => navigate("/login")}>
                        Sign in
                      </button>
                    </div>
                  </>
                )}
              </Reveal>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}
