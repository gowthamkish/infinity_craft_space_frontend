import { productPath } from "./productLink";
import { effectiveMetaDescription } from "./seoFallback";

// Pure product structured-data builders (no JSX, so they are unit
// testable). SEOHead re-exports these for existing callers.
// Keep in sync with SITE_URL in components/SEOHead.js.
const SITE_URL = "https://infinitycraftspace.com";

// Verified store policies for offer structured data (ReturnPolicy page +
// checkout shipping). Shipping is calculated at checkout by destination,
// so no shippingRate is claimed; handling time is only stated when the
// product itself carries processing days. Custom/personalised items are
// non-returnable per the policy — that condition cannot be expressed in
// MerchantReturnPolicy, so the FAQ/llms.txt copy states it in words.
export const merchantReturnPolicy = () => ({
  "@type": "MerchantReturnPolicy",
  applicableCountry: "IN",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
});

export const offerShippingDetails = (product = {}) => {
  const min = Number(product.processingDaysMin);
  const max = Number(product.processingDaysMax);
  const hasHandling = Number.isFinite(min) && Number.isFinite(max) && max > 0;
  return {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
    ...(hasHandling
      ? {
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            handlingTime: {
              "@type": "QuantitativeValue",
              minValue: min,
              maxValue: max,
              unitCode: "DAY",
            },
          },
        }
      : {}),
  };
};

export const offerExtras = (product) => ({
  itemCondition: "https://schema.org/NewCondition",
  hasMerchantReturnPolicy: merchantReturnPolicy(),
  shippingDetails: offerShippingDetails(product),
});

// Utility function to generate product-specific structured data
export const generateProductStructuredData = (product, reviews = []) => {
  const baseUrl = SITE_URL;
  const aggregateRating =
    reviews.length > 0
      ? {
          "@type": "AggregateRating",
          ratingValue:
            reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviews.length,
          reviewCount: reviews.length,
          bestRating: 5,
          worstRating: 1,
        }
      : null;

  const reviewStructuredData = reviews.slice(0, 5).map((review) => ({
    "@type": "Review",
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
    author: {
      "@type": "Person",
      name: review.user?.firstName || "Anonymous",
    },
    reviewBody: review.comment,
    datePublished: review.createdAt,
  }));

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    // Full description when there is a real one; otherwise the same
    // generated summary the meta tags use, never an empty/thin string.
    description:
      product.description?.trim().length >= 50
        ? product.description
        : effectiveMetaDescription(product),
    image: [
      product.images?.[0]?.url ||
        product.image?.url ||
        `${baseUrl}/ICS_Logo.jpeg`,
    ],
    sku: product.sku || product._id,
    brand: {
      "@type": "Brand",
      name: "Infinity Craft Space",
    },
    category: product.category,
    offers: (() => {
      const url = `${baseUrl}${productPath(product)}`;
      const availability =
        product.trackInventory === false || product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock";
      const seller = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Infinity Craft Space" };
      const priceValidUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      // Jasmine / Mullai string: one offer per length, so answer engines can quote each price
      if (product.showStringSizePicker && product.stringSizes?.length > 0) {
        const prices = product.stringSizes.map((s) => s.price);
        return {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: prices.length,
          availability,
          seller,
          ...offerExtras(product),
          offers: [...product.stringSizes]
            .sort((a, b) => a.inches - b.inches)
            .map((s) => ({ "@type": "Offer", name: `${s.inches} inch`, price: s.price, priceCurrency: "INR", availability, url, priceValidUntil, seller, ...offerExtras(product) })),
        };
      }
      return {
        "@type": "Offer",
        price: product.price,
        priceCurrency: "INR",
        availability,
        url,
        priceValidUntil,
        seller,
        ...offerExtras(product),
      };
    })(),
    aggregateRating: aggregateRating,
    review: reviewStructuredData.length > 0 ? reviewStructuredData : undefined,
  };
};

