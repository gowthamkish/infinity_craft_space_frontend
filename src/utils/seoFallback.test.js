import { describe, it, expect } from "vitest";
import {
  buildKeywords,
  buildMetaDescription,
  effectiveKeywords,
  effectiveMetaDescription,
} from "./seoFallback";

const product = {
  name: "Rose Crochet Hair Clip",
  category: "Hair Accessories",
  subCategory: "Hair Clips",
  tags: ["crochet", "festive look"],
  colors: [
    { name: "Red", visibleToUsers: true },
    { name: "Pink", visibleToUsers: true },
    { name: "Secret Blue", visibleToUsers: false },
  ],
  showColorPickerToUsers: true,
  isCustomizable: true,
  description: "A soft crochet rose clip for festive hairstyles.",
};

describe("buildKeywords", () => {
  it("derives 6-10 lowercase phrases from name, category, tags and colours", () => {
    const k = buildKeywords(product);
    expect(k.length).toBeGreaterThanOrEqual(6);
    expect(k.length).toBeLessThanOrEqual(10);
    expect(k).toContain("rose crochet hair clip");
    expect(k).toContain("hair clips");
    expect(k).toContain("hair accessories");
    expect(k).toContain("crochet");
    expect(k).toContain("red hair clips");
    expect(k.every((x) => x === x.toLowerCase())).toBe(true);
    expect(new Set(k).size).toBe(k.length);
  });

  it("never claims colours that are hidden from users", () => {
    expect(buildKeywords(product).join(" ")).not.toContain("secret blue");
    const hidden = { ...product, showColorPickerToUsers: false };
    expect(buildKeywords(hidden).join(" ")).not.toContain("red hair clips");
  });

  it("only mentions customisable when the product is", () => {
    expect(buildKeywords(product)).toContain("customisable hair clips");
    const plain = buildKeywords({ ...product, isCustomizable: false });
    expect(plain.join(" ")).not.toContain("customisable hair clips");
  });

  it("still returns 6 keywords for a sparse product", () => {
    const k = buildKeywords({ name: "Potli Bag" });
    expect(k.length).toBeGreaterThanOrEqual(6);
    expect(k[0]).toBe("potli bag");
    expect(buildKeywords({}).length).toBeGreaterThanOrEqual(6);
    expect(buildKeywords().length).toBeGreaterThanOrEqual(6);
  });

  it("accepts comma-string tags and de-duplicates against the name", () => {
    const k = buildKeywords({ name: "Resin Tray", category: "Resin", tags: "resin tray, home decor" });
    expect(k.filter((x) => x === "resin tray")).toHaveLength(1);
    expect(k).toContain("home decor");
  });
});

describe("buildMetaDescription", () => {
  it("composes a 120-155 char summary from a thin description", () => {
    const meta = buildMetaDescription(product);
    expect(meta.length).toBeGreaterThanOrEqual(120);
    expect(meta.length).toBeLessThanOrEqual(155);
    expect(meta).toContain("Rose Crochet Hair Clip");
    expect(meta).toContain("customisable");
  });

  it("uses a good description, truncated at a word boundary to <=155", () => {
    const long = {
      name: "Embroidery Hoop",
      category: "Hoops",
      description:
        "Hand embroidered floral hoop art made on natural cotton fabric with wooden frame, " +
        "suitable for living room walls, bedrooms, nurseries, housewarming gifts, wedding gifts " +
        "and festive home decoration in every season of the year.",
    };
    const meta = buildMetaDescription(long);
    expect(meta.length).toBeLessThanOrEqual(155);
    expect(meta.endsWith("…")).toBe(true);
    expect(meta).not.toMatch(/\s…$/);
  });

  it("prefixes the name so duplicate descriptions still differ", () => {
    const shared = "Beautiful handmade piece crafted with care for gifting and everyday use at home.";
    const a = buildMetaDescription({ name: "Alpha Keychain", description: shared });
    const b = buildMetaDescription({ name: "Beta Keychain", description: shared });
    expect(a).not.toBe(b);
    expect(a).toContain("Alpha Keychain");
    expect(b).toContain("Beta Keychain");
  });

  it("works with no description at all, using category and colours", () => {
    const meta = buildMetaDescription({ ...product, description: "" });
    expect(meta.length).toBeGreaterThanOrEqual(120);
    expect(meta.length).toBeLessThanOrEqual(155);
    expect(meta).toContain("Rose Crochet Hair Clip");
    expect(meta).toContain("Red");
    expect(meta).not.toContain("Secret Blue");
  });

  it("strips markdown/html from the description", () => {
    const meta = buildMetaDescription({
      name: "Jadabilla",
      description: "**Traditional** <b>jadabilla</b> [hair accessory](/products) for bridal looks.",
    });
    expect(meta).not.toMatch(/[*<>[\]()]/);
    expect(meta).toContain("Traditional jadabilla hair accessory");
  });

  it("falls back to a shop summary for an empty product", () => {
    const meta = buildMetaDescription({});
    expect(meta).toContain("Infinity Craft Space");
    expect(meta.length).toBeLessThanOrEqual(155);
  });
});

describe("effectiveMetaDescription", () => {
  it("keeps a usable stored summary", () => {
    const stored = "Buy the Rose Crochet Hair Clip online — handmade, customisable and delivered across India.";
    expect(effectiveMetaDescription({ ...product, seoDescription: stored })).toBe(stored);
  });

  it("truncates an over-long stored summary instead of regenerating", () => {
    const stored = `Rose clip ${"with lovely handmade detail ".repeat(10)}`.trim();
    const meta = effectiveMetaDescription({ ...product, seoDescription: stored });
    expect(meta.length).toBeLessThanOrEqual(155);
    expect(meta.startsWith("Rose clip")).toBe(true);
  });

  it("regenerates when the stored summary is missing or too thin", () => {
    expect(effectiveMetaDescription(product)).toBe(buildMetaDescription(product));
    expect(effectiveMetaDescription({ ...product, seoDescription: "Nice clip" }))
      .toBe(buildMetaDescription(product));
    expect(effectiveMetaDescription({ ...product, seoDescription: "   " }))
      .toBe(buildMetaDescription(product));
  });
});

describe("effectiveKeywords", () => {
  it("keeps stored keywords when there are at least three", () => {
    const stored = ["rose clip", "crochet clip india", "festive hair clip"];
    expect(effectiveKeywords({ ...product, seoKeywords: stored })).toEqual(stored);
  });

  it("tops up one or two stored keywords instead of dropping them", () => {
    const k = effectiveKeywords({ ...product, seoKeywords: ["my own phrase"] });
    expect(k[0]).toBe("my own phrase");
    expect(k.length).toBeGreaterThanOrEqual(6);
  });

  it("generates when none are stored, and accepts a comma string", () => {
    expect(effectiveKeywords(product)).toEqual(buildKeywords(product));
    expect(effectiveKeywords({ ...product, seoKeywords: "a, b, c" })).toEqual(["a", "b", "c"]);
    expect(effectiveKeywords({ ...product, seoKeywords: [] })).toEqual(buildKeywords(product));
  });
});
