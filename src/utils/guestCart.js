/**
 * Guest cart persistence.
 *
 * Guests have no backend cart, so their cart lines are kept in localStorage
 * (versioned key) and rehydrated on load. Only a whitelisted product snapshot
 * is stored — enough to render the cart/checkout and to send productId +
 * quantity to the server, which reprices everything. Nothing sensitive
 * (tokens, user data, arbitrary product fields) is persisted.
 *
 * All functions are pure / storage-injectable so they can be unit-tested
 * without a DOM.
 */

export const GUEST_CART_KEY = "ics_guest_cart_v1";
export const GUEST_CART_VERSION = 1;
export const MAX_GUEST_CART_ITEMS = 50;
export const MAX_GUEST_CART_QTY = 99;
const MAX_NOTE_LENGTH = 300;
const MAX_NAME_LENGTH = 200;

const isFiniteNumber = (v) => typeof v === "number" && Number.isFinite(v);

const cleanString = (v, max = MAX_NAME_LENGTH) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;

/** Keep only the product fields cart/checkout rendering actually uses. */
export function sanitizeProductSnapshot(product) {
  if (!product || typeof product !== "object") return null;
  const id = product._id ?? product.id;
  if (id == null || String(id).trim() === "") return null;
  if (!isFiniteNumber(product.price) || product.price < 0) return null;

  const snapshot = {
    _id: String(id),
    name: cleanString(product.name) || "Product",
    price: product.price,
  };

  const slug = cleanString(product.slug, 200);
  if (slug) snapshot.slug = slug;
  const category = cleanString(product.category, 100);
  if (category) snapshot.category = category;
  const subCategory = cleanString(product.subCategory, 100);
  if (subCategory) snapshot.subCategory = subCategory;
  if (typeof product.isCustomizable === "boolean") {
    snapshot.isCustomizable = product.isCustomizable;
  }
  if (isFiniteNumber(product.compareAtPrice) && product.compareAtPrice > product.price) {
    snapshot.compareAtPrice = product.compareAtPrice;
  }
  if (typeof product.showHoopSizePicker === "boolean") snapshot.showHoopSizePicker = product.showHoopSizePicker;
  if (Array.isArray(product.hoopSizes)) snapshot.hoopSizes = product.hoopSizes.slice(0, 20);
  if (typeof product.showStringSizePicker === "boolean") snapshot.showStringSizePicker = product.showStringSizePicker;
  if (Array.isArray(product.stringSizes)) snapshot.stringSizes = product.stringSizes.slice(0, 20);
  if (isFiniteNumber(product.stock)) snapshot.stock = product.stock;
  if (isFiniteNumber(product.lowStockThreshold)) {
    snapshot.lowStockThreshold = product.lowStockThreshold;
  }
  if (typeof product.trackInventory === "boolean") {
    snapshot.trackInventory = product.trackInventory;
  }
  if (isFiniteNumber(product.weightInGrams) && product.weightInGrams > 0) {
    snapshot.weightInGrams = product.weightInGrams;
  }

  // Thumbnail: first image URL only (checkout renders images[0].url / image).
  const firstImageUrl =
    cleanString(product.images?.[0]?.url, 1000) ||
    cleanString(product.image?.url, 1000) ||
    cleanString(product.image, 1000);
  if (firstImageUrl) snapshot.images = [{ url: firstImageUrl }];

  return snapshot;
}

const cleanSize = (v) => {
  if (isFiniteNumber(v)) return v;
  return cleanString(v, 32);
};

/**
 * Validate + normalize one cart line. Returns null for anything unusable.
 * totalPrice is always recomputed from the snapshot price — a stored total
 * is never trusted (and the server reprices at checkout anyway).
 */
export function sanitizeCartItem(item) {
  if (!item || typeof item !== "object") return null;
  const product = sanitizeProductSnapshot(item.product);
  if (!product) return null;

  const quantity = Math.floor(Number(item.quantity));
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  const cappedQuantity = Math.min(quantity, MAX_GUEST_CART_QTY);

  const line = {
    product,
    quantity: cappedQuantity,
    totalPrice: Math.round(product.price * cappedQuantity * 100) / 100,
  };

  const customNote = cleanString(item.customNote, MAX_NOTE_LENGTH);
  if (customNote) line.customNote = customNote;
  const hoopSize = cleanSize(item.selectedHoopSize);
  if (hoopSize != null) line.selectedHoopSize = hoopSize;
  const stringSize = cleanSize(item.selectedStringSize);
  if (stringSize != null) line.selectedStringSize = stringSize;

  return line;
}

const lineKey = (item) =>
  `${item.product._id}|${item.selectedStringSize ?? ""}|${item.selectedHoopSize ?? ""}`;

/** Sanitize a list, drop invalid lines, merge duplicates, cap the count. */
export function sanitizeCartItems(items) {
  if (!Array.isArray(items)) return [];
  const byKey = new Map();
  for (const raw of items) {
    const line = sanitizeCartItem(raw);
    if (!line) continue;
    const key = lineKey(line);
    const existing = byKey.get(key);
    if (existing) {
      existing.quantity = Math.min(
        existing.quantity + line.quantity,
        MAX_GUEST_CART_QTY,
      );
      existing.totalPrice =
        Math.round(existing.product.price * existing.quantity * 100) / 100;
      if (!existing.customNote && line.customNote) {
        existing.customNote = line.customNote;
      }
    } else if (byKey.size < MAX_GUEST_CART_ITEMS) {
      byKey.set(key, line);
    }
  }
  return [...byKey.values()];
}

export function serializeGuestCart(items, now = Date.now()) {
  return JSON.stringify({
    v: GUEST_CART_VERSION,
    savedAt: now,
    items: sanitizeCartItems(items),
  });
}

/** Parse a stored guest cart. Any corruption/version mismatch → empty cart. */
export function parseGuestCart(raw) {
  if (!raw || typeof raw !== "string") return [];
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!data || typeof data !== "object" || data.v !== GUEST_CART_VERSION) {
    return [];
  }
  return sanitizeCartItems(data.items);
}

const defaultStorage = () => {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null; // localStorage can throw (privacy mode / disabled storage)
  }
};

export function loadGuestCart(storage = defaultStorage()) {
  if (!storage) return [];
  try {
    return parseGuestCart(storage.getItem(GUEST_CART_KEY));
  } catch {
    return [];
  }
}

export function saveGuestCart(items, storage = defaultStorage()) {
  if (!storage) return;
  try {
    const clean = sanitizeCartItems(items);
    if (clean.length === 0) {
      storage.removeItem(GUEST_CART_KEY);
    } else {
      storage.setItem(GUEST_CART_KEY, serializeGuestCart(clean));
    }
  } catch {
    /* quota / privacy mode — cart simply won't survive a reload */
  }
}

export function clearGuestCart(storage = defaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(GUEST_CART_KEY);
  } catch {
    /* ignore */
  }
}
