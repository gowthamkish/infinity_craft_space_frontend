import { describe, it, expect } from "vitest";
import {
  generateProductStructuredData,
  merchantReturnPolicy,
  offerShippingDetails,
} from "../../utils/productSchema";

const product = {
  _id: "abc123",
  name: "Rose Crochet Keychain",
  slug: "rose-crochet-keychain",
  price: 299,
  stock: 5,
  category: "Crochet",
  description: "A handmade crochet rose keychain, made to order in India.",
  images: [{ url: "https://res.cloudinary.com/x/rose.jpg" }],
};

describe("product structured data completeness", () => {
  it("includes brand, sku, condition, verified returns and IN shipping", () => {
    const sd = generateProductStructuredData(product, []);
    expect(sd.brand).toEqual({ "@type": "Brand", name: "Infinity Craft Space" });
    expect(sd.sku).toBe("abc123");
    expect(sd.offers.itemCondition).toBe("https://schema.org/NewCondition");
    expect(sd.offers.hasMerchantReturnPolicy.merchantReturnDays).toBe(7);
    expect(sd.offers.hasMerchantReturnPolicy.applicableCountry).toBe("IN");
    expect(sd.offers.shippingDetails.shippingDestination.addressCountry).toBe("IN");
    // Shipping is calculated at checkout: no invented rate or transit time.
    expect(sd.offers.shippingDetails.shippingRate).toBeUndefined();
    expect(sd.offers.shippingDetails.deliveryTime).toBeUndefined();
  });

  it("states handling time only from the product's own processing days", () => {
    const sd = generateProductStructuredData(
      { ...product, isCustomizable: true, processingDaysMin: 10, processingDaysMax: 12 },
      [],
    );
    const handling = sd.offers.shippingDetails.deliveryTime.handlingTime;
    expect(handling.minValue).toBe(10);
    expect(handling.maxValue).toBe(12);
  });

  it("adds the same extras to every string-length offer", () => {
    const sd = generateProductStructuredData(
      {
        ...product,
        showStringSizePicker: true,
        stringSizes: [
          { inches: 4, price: 99 },
          { inches: 8, price: 149 },
        ],
      },
      [],
    );
    expect(sd.offers["@type"]).toBe("AggregateOffer");
    expect(sd.offers.itemCondition).toBe("https://schema.org/NewCondition");
    for (const offer of sd.offers.offers) {
      expect(offer.hasMerchantReturnPolicy.merchantReturnDays).toBe(7);
      expect(offer.shippingDetails.shippingDestination.addressCountry).toBe("IN");
    }
  });

  it("return policy matches the Return Policy page (7 days, by mail)", () => {
    const policy = merchantReturnPolicy();
    expect(policy.returnPolicyCategory).toBe(
      "https://schema.org/MerchantReturnFiniteReturnWindow",
    );
    expect(policy.returnMethod).toBe("https://schema.org/ReturnByMail");
    expect(offerShippingDetails().shippingDestination.addressCountry).toBe("IN");
  });
});
