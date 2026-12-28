/**
 * Guest wishlist persistence — mirrors guestCart.js.
 * Guests have no backend wishlist, so saved products are kept in
 * localStorage as a whitelisted snapshot and merged into the account
 * wishlist on login. Pure / storage-injectable for unit tests.
 */
import { sanitizeProductSnapshot } from "./guestCart";

export const GUEST_WISHLIST_KEY = "ics_guest_wishlist_v1";
export const GUEST_WISHLIST_VERSION = 1;
export const MAX_GUEST_WISHLIST_ITEMS = 50;

/** Sanitize + dedupe a list of product snapshots, capped. */
export function sanitizeWishlistItems(items) {
  if (!Array.isArray(items)) return [];
  const byId = new Map();
  for (const raw of items) {
    const snap = sanitizeProductSnapshot(raw);
    if (snap && !byId.has(snap._id) && byId.size < MAX_GUEST_WISHLIST_ITEMS) {
      byId.set(snap._id, snap);
    }
  }
  return [...byId.values()];
}

/** Pure toggle: returns { items, added } — added=false when removed/full. */
export function toggleWishlistItem(items, product) {
  const clean = sanitizeWishlistItems(items);
  const snap = sanitizeProductSnapshot(product);
  if (!snap) return { items: clean, added: false, invalid: true };
  if (clean.some((p) => p._id === snap._id)) {
    return { items: clean.filter((p) => p._id !== snap._id), added: false };
  }
  if (clean.length >= MAX_GUEST_WISHLIST_ITEMS) {
    return { items: clean, added: false, full: true };
  }
  return { items: [...clean, snap], added: true };
}

export function serializeGuestWishlist(items, now = Date.now()) {
  return JSON.stringify({
    v: GUEST_WISHLIST_VERSION,
    savedAt: now,
    items: sanitizeWishlistItems(items),
  });
}

export function parseGuestWishlist(raw) {
  if (!raw || typeof raw !== "string") return [];
  let data;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!data || typeof data !== "object" || data.v !== GUEST_WISHLIST_VERSION) return [];
  return sanitizeWishlistItems(data.items);
}

const defaultStorage = () => {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch { return null; }
};

export function loadGuestWishlist(storage = defaultStorage()) {
  if (!storage) return [];
  try { return parseGuestWishlist(storage.getItem(GUEST_WISHLIST_KEY)); }
  catch { return []; }
}

export function saveGuestWishlist(items, storage = defaultStorage()) {
  if (!storage) return;
  try {
    const clean = sanitizeWishlistItems(items);
    if (clean.length === 0) storage.removeItem(GUEST_WISHLIST_KEY);
    else storage.setItem(GUEST_WISHLIST_KEY, serializeGuestWishlist(clean));
  } catch { /* quota / privacy mode */ }
}

export function clearGuestWishlist(storage = defaultStorage()) {
  if (!storage) return;
  try { storage.removeItem(GUEST_WISHLIST_KEY); } catch { /* ignore */ }
}
