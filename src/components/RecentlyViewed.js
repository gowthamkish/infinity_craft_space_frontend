import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiX } from "react-icons/fi";
import { useRecentlyViewed } from "../hooks/useRecentlyViewed";
import { useGetProductQuery } from "../services/productsApi";
import { sanitiseRecentlyViewed, mergeLiveProduct, shouldPruneRecentlyViewed } from "../utils/recentlyViewed";
import { productPath } from "../utils/productLink";
import { buildCloudinaryUrl } from "../utils/cloudinary";
import { PLACEHOLDER_SRC, onImgError } from "../utils/imageFallback";

// Recently-viewed rail (mobile home). Entries are recorded on the PDP;
// each one is re-validated against the live product API before it renders
// (fresh name/price/image, hidden + pruned when the product is gone or
// deactivated). Hidden entirely when there is nothing valid to show, and
// never rendered above 768px so desktop home is unchanged.

function useIsMobileViewport() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return isMobile;
}

function RecentlyViewedCard({ stored, onRemove }) {
  const { data: live, error } = useGetProductQuery(stored._id);

  useEffect(() => {
    if (shouldPruneRecentlyViewed(error)) onRemove(stored._id);
  }, [error, onRemove, stored._id]);

  const product = mergeLiveProduct(stored, live);
  if (!product) return null; // loading, gone, or inactive — render nothing

  const img = product.images?.[0]?.url || product.image?.url || product.image;
  return (
    <article className="m-recent-card">
      <Link to={productPath(product)} className="m-recent-card__media" aria-label={`View ${product.name}`}>
        <img
          src={buildCloudinaryUrl(img, 320) || PLACEHOLDER_SRC}
          alt=""
          width="160"
          height="160"
          loading="lazy"
          decoding="async"
          onError={onImgError}
        />
      </Link>
      <button
        type="button"
        className="m-recent-card__remove"
        onClick={() => onRemove(product._id)}
        aria-label={`Remove ${product.name} from recently viewed`}
      >
        <FiX size={14} aria-hidden="true" />
      </button>
      <Link to={productPath(product)} className="m-recent-card__name">{product.name}</Link>
      {Number.isFinite(product.price) && (
        <span className="m-recent-card__price">₹{Number(product.price).toLocaleString("en-IN")}</span>
      )}
    </article>
  );
}

export default function RecentlyViewed({ limit = 8 }) {
  const isMobile = useIsMobileViewport();
  const { recentlyViewed, clearAll, removeProduct } = useRecentlyViewed();
  const entries = useMemo(
    () => sanitiseRecentlyViewed(recentlyViewed, limit),
    [recentlyViewed, limit],
  );

  if (!isMobile || entries.length === 0) return null;

  return (
    <section className="m-recent" aria-label="Recently viewed">
      <div className="m-recent__head">
        <h2 className="m-recent__title">Recently viewed</h2>
        <button type="button" className="m-recent__clear" onClick={clearAll}>
          Clear
        </button>
      </div>
      <div className="m-recent-rail" data-ptr-ignore>
        {entries.map((stored) => (
          <RecentlyViewedCard key={stored._id} stored={stored} onRemove={removeProduct} />
        ))}
      </div>
    </section>
  );
}
