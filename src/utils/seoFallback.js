// Deterministic SEO fallbacks for products that have no stored keywords /
// search summary yet (most of the catalogue). Mirror of the backend's
// generation rules — keep the two in sync so the page Google renders in the
// browser matches the prerendered / bulk-fixed values.
//
// Only facts already on the product (name, category, subCategory, tags,
// visible colours, customisable flag, description) plus shop-level truths
// from the site copy (Infinity Craft Space, handmade & customisable crafts,
// delivered across India) are used. Nothing is invented per product: no
// materials, sizes, prices, ratings or delivery promises.

const META_MAX = 155;
const META_TARGET_MIN = 120;
// A stored summary shorter than this is treated as missing and regenerated.
const META_STORED_MIN = 50;
const KEYWORDS_MIN = 6;
const KEYWORDS_MAX = 10;
// Stored keywords are trusted as-is from this many entries; fewer are topped
// up with generated ones so the admin's own phrases are never dropped.
const KEYWORDS_STORED_MIN = 3;

// Shop-level phrases, true for every product, used only to pad sparse
// products up to the minimum keyword count.
const SHOP_KEYWORDS = [
  "handmade gifts india",
  "customisable gifts india",
  "handmade in india",
  "personalised gifts india",
  "handmade crafts india",
  "infinity craft space",
];

const cleanText = (value) =>
  String(value || "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // markdown images -> alt text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // markdown links -> link text
    .replace(/<[^>]+>/g, " ") // html tags
    .replace(/[#>*_`~]+/g, " ") // markdown decoration
    .replace(/\s+/g, " ")
    .trim();

const lowerFirst = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const sentence = (s) => {
  const t = cleanText(s).replace(/[\s,;:—-]+$/, "");
  return t ? (/[.!?…]$/.test(t) ? t : `${t}.`) : "";
};

// Truncate at a word boundary (never mid-word), ellipsis included in `max`.
export const truncateMeta = (text, max = META_MAX) => {
  const value = cleanText(text);
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:—-]+$/, "")}…`;
};

const colourNames = (p) => {
  // Mirror productFaq: only claim colours when the picker is shown to users.
  if (!p?.showColorPickerToUsers) return [];
  const raw = p.colors || p.colours || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && (typeof c === "string" || c.visibleToUsers !== false))
    .map((c) => cleanText(typeof c === "string" ? c : c.name))
    .filter(Boolean);
};

const tagList = (p) => {
  const raw = p?.tags;
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [];
  return list.map((t) => cleanText(t)).filter(Boolean);
};

const cleanPhrase = (value) =>
  cleanText(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** 6–10 lowercase keyword phrases derived from the product's own fields. */
export function buildKeywords(p = {}) {
  const name = cleanPhrase(p.name);
  const category = cleanPhrase(p.category);
  const subCategory = cleanPhrase(p.subCategory);
  const kind = subCategory || category; // most specific type word we have
  const colours = colourNames(p).map(cleanPhrase).filter(Boolean);

  const candidates = [
    name,
    subCategory,
    category,
    kind && `handmade ${kind}`,
    ...tagList(p).map(cleanPhrase),
    ...colours.map((c) => (kind ? `${c} ${kind}` : c)),
    p.isCustomizable && kind && `customisable ${kind}`,
    p.isCustomizable && kind && `personalised ${kind}`,
    name && `${name} india`,
    kind && `${kind} india`,
    ...SHOP_KEYWORDS,
  ];

  const seen = new Set();
  const keywords = [];
  for (const phrase of candidates) {
    const k = cleanPhrase(phrase || "");
    if (!k || k.length > 60 || seen.has(k)) continue;
    seen.add(k);
    keywords.push(k);
    if (keywords.length >= KEYWORDS_MAX) break;
  }
  return keywords;
}

/**
 * Unique search summary, aiming for 120–155 characters, never over 155.
 * Built from the description when there is a usable one, otherwise composed
 * from name / category / customisable / colours, finished with a shop line.
 */
export function buildMetaDescription(p = {}) {
  const name = cleanText(p.name);
  const category = cleanText(p.category);
  const subCategory = cleanText(p.subCategory);
  const desc = cleanText(p.description);
  const colours = colourNames(p);
  const mentions = (text, needle) =>
    Boolean(needle) && text.toLowerCase().includes(needle.toLowerCase());

  // A decent description is the most unique summary available. Prefix the
  // name when the text doesn't mention it, so products sharing a copied
  // description still get distinct summaries.
  if (desc.length >= 110) {
    const withName = name && !mentions(desc, name) ? `${name} — ${lowerFirst(desc)}` : desc;
    return truncateMeta(sentence(withName));
  }

  const parts = [];
  if (desc) {
    parts.push(sentence(name && !mentions(desc, name) ? `${name} — ${lowerFirst(desc)}` : desc));
  } else if (name) {
    const kind = subCategory || category;
    parts.push(sentence(kind ? `${name}, ${kind.toLowerCase()} from Infinity Craft Space` : `${name} from Infinity Craft Space`));
  }

  // Optional grounded sentences, added while there is room for a shop line.
  const optional = [
    p.isCustomizable ? "Made to order and customisable." : "",
    colours.length
      ? `Available in ${colours.slice(0, 3).join(", ")}${colours.length > 3 ? " and more" : ""}.`
      : "",
    category && !mentions(parts.join(" "), category)
      ? `Part of our ${category} collection.`
      : "",
    subCategory && subCategory !== category && !mentions(parts.join(" "), subCategory)
      ? `From our ${subCategory} range.`
      : "",
    // Shop-level filler for very sparse products (true of the whole shop).
    "Browse our handmade and customisable crafts and gifts.",
  ].filter(Boolean);

  let text = parts.join(" ");
  for (const extra of optional) {
    if (text.length >= META_TARGET_MIN) break;
    if (mentions(text, extra.replace(/\.$/, ""))) continue;
    const next = text ? `${text} ${extra}` : extra;
    if (next.length <= META_MAX) text = next;
  }

  if (text.length < META_TARGET_MIN) {
    const tails = [
      " Shop at Infinity Craft Space, delivered across India.",
      " Delivered across India from Infinity Craft Space.",
      " Shop handmade gifts at Infinity Craft Space.",
      " Delivered across India.",
      " From Infinity Craft Space.",
    ];
    const fitting = tails.filter((t) => text.length + t.length <= META_MAX);
    const tail =
      fitting.find((t) => text.length + t.length >= META_TARGET_MIN) ||
      fitting.sort((a, b) => b.length - a.length)[0] ||
      "";
    // Don't repeat the shop name / delivery line if the text already has it.
    if (tail && !mentions(text, tail.trim().replace(/\.$/, ""))) text += tail;
  }

  if (!text) {
    text =
      "Shop handmade & customisable crafts at Infinity Craft Space — hair accessories, embroidery hoops, keychains, potli bags & gifts, delivered across India.";
  }
  return truncateMeta(text);
}

/** Stored summary when usable, otherwise the generated one. */
export function effectiveMetaDescription(p = {}) {
  const stored = cleanText(p.seoDescription);
  if (stored.length >= META_STORED_MIN) return truncateMeta(stored);
  return buildMetaDescription(p);
}

/** Stored keywords when usable (topped up if only one or two), else generated. */
export function effectiveKeywords(p = {}) {
  const raw = p.seoKeywords;
  const stored = (Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [])
    .map((k) => cleanText(k))
    .filter(Boolean);
  const seen = new Set();
  const unique = stored.filter((k) => {
    const key = k.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (unique.length >= KEYWORDS_STORED_MIN) return unique.slice(0, KEYWORDS_MAX);
  if (unique.length === 0) return buildKeywords(p);
  const merged = [...unique];
  for (const k of buildKeywords(p)) {
    if (merged.length >= Math.max(KEYWORDS_MIN, unique.length)) break;
    if (!seen.has(k.toLowerCase())) merged.push(k);
  }
  return merged.slice(0, KEYWORDS_MAX);
}
