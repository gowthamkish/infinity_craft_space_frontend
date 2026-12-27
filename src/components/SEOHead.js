import React from "react";
import { Helmet } from "react-helmet-async";
import { productPath } from "../utils/productLink";
import { effectiveMetaDescription } from "../utils/seoFallback";

// Canonical/OG/JSON-LD always point at the production host — never
// window.location.origin, which would leak localhost/preview/app origins
// into canonicals and structured data.
export const SITE_URL = "https://infinitycraftspace.com";
export const getBaseUrl = () => SITE_URL;

export const DEFAULT_TITLE =
  "Infinity Craft Space — Handmade & Customisable Gifts";
export const DEFAULT_DESCRIPTION =
  "Shop handmade & customisable crafts at Infinity Craft Space — hair accessories, embroidery hoops, keychains, potli bags & gifts, delivered across India.";
export const DEFAULT_KEYWORDS =
  "Infinity Craft Space, infinitycraftspace, handmade gifts India, customisable gifts, hair accessories, embroidery hoops, handmade keychains, potli bags, jadabilla, personalised gifts";

// Truncate at a word boundary (never mid-word), ellipsis included in `max`.
export const truncateAtWord = (text, max) => {
  const value = String(text || "");
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
};

// Normalise a caller-supplied URL to the production host: relative paths get
// prefixed, the bare host gains its trailing slash.
const absoluteUrl = (value) => {
  if (!value) return null;
  const url = value.startsWith("/") ? `${SITE_URL}${value}` : value;
  return url === SITE_URL ? `${SITE_URL}/` : url;
};

const SEOHead = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  url,
  image,
  type = "website",
  structuredData = null,
  canonical = null,
  noindex = false,
  nofollow = false,
  author = "Infinity Craft Space",
  publishedTime = null,
  modifiedTime = null,
  category = null,
  tags = [],
  price = null,
  currency = "INR",
  availability = null,
  rating = null,
  reviewCount = null,
}) => {
  const optimizedTitle = truncateAtWord(title || DEFAULT_TITLE, 60);
  const optimizedDescription = truncateAtWord(
    description || DEFAULT_DESCRIPTION,
    160,
  );

  const resolvedCanonical =
    absoluteUrl(canonical) ||
    (typeof window !== "undefined"
      ? `${SITE_URL}${window.location.pathname === "/" ? "/" : window.location.pathname.replace(/\/+$/, "")}`
      : `${SITE_URL}/`);
  const resolvedUrl = absoluteUrl(url) || resolvedCanonical;
  const resolvedImage = absoluteUrl(image) || `${SITE_URL}/ICS_Logo.jpeg`;

  // Generate structured data based on page type
  const generateStructuredData = () => {
    const baseOrganization = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Infinity Craft Space",
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/ICS_Logo.jpeg`,
      description:
        "Handmade and customisable crafts and gifts — hair accessories, embroidery hoops, keychains and potli bags, delivered across India.",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        url: `${SITE_URL}/contact-us`,
      },
      sameAs: [
        "https://www.facebook.com/infinitycraftspace",
        "https://www.instagram.com/infinity_craft_space/",
        "https://twitter.com/infinitycraftspace",
      ],
    };

    if (structuredData) {
      return structuredData;
    }

    const sdImage = resolvedImage;

    // Default structured data based on page type
    if (type === "product") {
      return {
        "@context": "https://schema.org",
        "@type": "Product",
        name: title.replace(" - Infinity Craft Space", ""),
        description: optimizedDescription,
        image: [sdImage],
        brand: {
          "@type": "Brand",
          name: "Infinity Craft Space",
        },
        offers: price
          ? {
              "@type": "Offer",
              price: price,
              priceCurrency: currency,
              availability: availability || "https://schema.org/InStock",
              url: resolvedUrl,
              hasMerchantReturnPolicy:
                "https://infinitycraftspace.com/return-policy",
              shippingDetails: {
                "@type": "OfferShippingDetails",
                shippingDestination: {
                  "@type": "DefinedRegion",
                  addressCountry: "IN",
                },
                shippingRate: {
                  "@type": "MonetaryAmount",
                  price: "0",
                  priceCurrency: currency,
                },
                deliveryTime: {
                  "@type": "ShippingDeliveryTime",
                  minValue: 2,
                  maxValue: 7,
                  unitText: "day",
                },
              },
            }
          : undefined,
        aggregateRating:
          rating && reviewCount
            ? {
                "@type": "AggregateRating",
                ratingValue: rating,
                reviewCount: reviewCount,
                bestRating: 5,
                worstRating: 1,
              }
            : undefined,
      };
    }

    if (type === "website" || type === "homepage") {
      return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Infinity Craft Space",
        url: `${SITE_URL}/`,
        description: optimizedDescription,
        publisher: baseOrganization,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/products?search={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      };
    }

    if (type === "article" || type === "review") {
      return {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: title.replace(" - Infinity Craft Space", ""),
        description: optimizedDescription,
        image: [sdImage],
        author: {
          "@type": "Person",
          name: author,
        },
        publisher: baseOrganization,
        datePublished: publishedTime,
        dateModified: modifiedTime || publishedTime,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": resolvedUrl,
        },
      };
    }

    return baseOrganization;
  };

  const structuredDataJson = generateStructuredData();

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{optimizedTitle}</title>
      <meta name="description" content={optimizedDescription} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />

      {/* Canonical URL */}
      {resolvedCanonical && <link rel="canonical" href={resolvedCanonical} />}

      {/* Robots Meta */}
      <meta name="robots" content={noindex ? `noindex, ${nofollow ? "nofollow" : "follow"}` : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"} />

      {/* Open Graph Meta Tags */}
      <meta property="og:title" content={optimizedTitle} />
      <meta property="og:description" content={optimizedDescription} />
      <meta property="og:url" content={resolvedUrl} />
      <meta property="og:type" content={type} />
      {/* No hardcoded og:image width/height/type: product/blog images are
          not 1200x630 JPEGs, and wrong dimensions mislead scrapers. */}
      <meta property="og:image" content={resolvedImage} />
      <meta
        property="og:image:alt"
        content={`${title} - Infinity Craft Space`}
      />
      <meta property="og:site_name" content="Infinity Craft Space" />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter Card Meta Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={optimizedTitle} />
      <meta name="twitter:description" content={optimizedDescription} />
      <meta name="twitter:image" content={resolvedImage} />
      <meta
        name="twitter:image:alt"
        content={`${title} - Infinity Craft Space`}
      />
      <meta name="twitter:site" content="@infinitycraftspace" />
      <meta name="twitter:creator" content="@infinitycraftspace" />

      {/* Additional Meta Tags for Products */}
      {type === "product" && price && (
        <>
          <meta property="product:price:amount" content={price} />
          <meta property="product:price:currency" content={currency} />
          <meta
            property="product:availability"
            content={availability || "in stock"}
          />
        </>
      )}

      {/* Article Meta Tags */}
      {(type === "article" || type === "review") && (
        <>
          {publishedTime && (
            <meta property="article:published_time" content={publishedTime} />
          )}
          {modifiedTime && (
            <meta property="article:modified_time" content={modifiedTime} />
          )}
          {category && <meta property="article:section" content={category} />}
          {tags.length > 0 &&
            tags.map((tag) => (
              <meta key={tag} property="article:tag" content={tag} />
            ))}
        </>
      )}

      {/* Mobile Optimization */}
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="format-detection" content="telephone=no" />

      {/* Performance and Caching */}
      <meta httpEquiv="X-UA-Compatible" content="IE=edge" />

      {/* Structured Data JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(structuredDataJson, null, 2)}
      </script>
    </Helmet>
  );
};

export default SEOHead;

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
          offers: [...product.stringSizes]
            .sort((a, b) => a.inches - b.inches)
            .map((s) => ({ "@type": "Offer", name: `${s.inches} inch`, price: s.price, priceCurrency: "INR", availability, url, priceValidUntil, seller })),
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
      };
    })(),
    aggregateRating: aggregateRating,
    review: reviewStructuredData.length > 0 ? reviewStructuredData : undefined,
  };
};

// Utility function to generate breadcrumb structured data
export const generateBreadcrumbStructuredData = (breadcrumbs) => {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
};

// SEO constants
export const SEO_CONFIG = {
  SITE_NAME: "Infinity Craft Space",
  SITE_URL,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_IMAGE: `${SITE_URL}/ICS_Logo.jpeg`,
  TWITTER_HANDLE: "@infinitycraftspace",
  FACEBOOK_PAGE: "https://www.facebook.com/infinitycraftspace",
  INSTAGRAM_PAGE: "https://www.instagram.com/infinity_craft_space/",
};
