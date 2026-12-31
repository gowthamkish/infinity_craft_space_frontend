import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { STORE_FAQS, CUSTOM_ORDER_HOWTO } from "../storeFaq";
import { faqJsonLd } from "../productFaq";

describe("STORE_FAQS", () => {
  it("covers shipping, returns, guest checkout, personalisation and payment", () => {
    const text = STORE_FAQS.map((f) => `${f.q} ${f.a}`).join(" ");
    expect(text).toMatch(/delivers across India/);
    expect(text).toMatch(/within 7 days of delivery/);
    expect(text).toMatch(/Custom or personalised items are non-returnable/);
    expect(text).toMatch(/Guest checkout is available/);
    expect(text).toMatch(/10–12 business days/);
    expect(text).toMatch(/Razorpay/);
    expect(text).toMatch(/does not sell craft supplies/);
  });

  it("makes no unverified delivery-day or free-shipping claim", () => {
    const text = STORE_FAQS.map((f) => f.a).join(" ");
    expect(text).not.toMatch(/free shipping/i);
    expect(text).not.toMatch(/delivered in \d/i);
  });

  it("builds FAQPage JSON-LD with every visible Q&A", () => {
    const ld = faqJsonLd(STORE_FAQS);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity).toHaveLength(STORE_FAQS.length);
    expect(ld.mainEntity[0].acceptedAnswer.text).toBe(STORE_FAQS[0].a);
  });

  it("stays in sync with public/llms.txt", () => {
    const llms = readFileSync(new URL("../../../public/llms.txt", import.meta.url), "utf8");
    for (const faq of STORE_FAQS) {
      expect(llms).toContain(faq.q);
      expect(llms).toContain(faq.a);
    }
    expect(llms).toContain("https://infinitycraftspace.com/categories");
    expect(llms).toContain("https://infinitycraftspace.com/blog");
    expect(llms).toContain("https://www.instagram.com/infinity_craft_space/");
    expect(llms).toContain("https://www.facebook.com/infinitycraftspace");
    // The old inaccuracy ("...and craft supplies" as something sold) is gone;
    // only the explicit negation remains.
    expect(llms).not.toMatch(/keychains and craft supplies/);
  });
});

describe("CUSTOM_ORDER_HOWTO", () => {
  it("has ordered steps matching the visible home steps", () => {
    expect(CUSTOM_ORDER_HOWTO["@type"]).toBe("HowTo");
    expect(CUSTOM_ORDER_HOWTO.step.map((s) => s.position)).toEqual([1, 2, 3]);
    expect(CUSTOM_ORDER_HOWTO.step[1].name).toMatch(/Personalize/);
  });
});
