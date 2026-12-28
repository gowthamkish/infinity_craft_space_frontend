import { describe, it, expect } from "vitest";
import {
  GUEST_WISHLIST_KEY,
  MAX_GUEST_WISHLIST_ITEMS,
  sanitizeWishlistItems,
  toggleWishlistItem,
  parseGuestWishlist,
  loadGuestWishlist,
  saveGuestWishlist,
  clearGuestWishlist,
} from "../guestWishlist";

const product = (id) => ({
  _id: id, name: `Product ${id}`, price: 100, slug: `p-${id}`,
  images: [{ url: "https://example.com/a.jpg" }], secretField: "drop me",
});

const fakeStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
    map,
  };
};

describe("guestWishlist", () => {
  it("sanitizes snapshots and dedupes by id", () => {
    const items = sanitizeWishlistItems([product("1"), product("1"), product("2"), null, { name: "no id" }]);
    expect(items.map((p) => p._id)).toEqual(["1", "2"]);
    expect(items[0].secretField).toBeUndefined();
  });

  it("toggle adds then removes", () => {
    const added = toggleWishlistItem([], product("1"));
    expect(added.added).toBe(true);
    expect(added.items).toHaveLength(1);
    const removed = toggleWishlistItem(added.items, product("1"));
    expect(removed.added).toBe(false);
    expect(removed.items).toHaveLength(0);
  });

  it("caps at max items and reports full", () => {
    const many = Array.from({ length: MAX_GUEST_WISHLIST_ITEMS }, (_, i) => product(String(i)));
    const result = toggleWishlistItem(many, product("overflow"));
    expect(result.full).toBe(true);
    expect(result.items).toHaveLength(MAX_GUEST_WISHLIST_ITEMS);
  });

  it("round-trips through storage and clears", () => {
    const storage = fakeStorage();
    saveGuestWishlist([product("1")], storage);
    expect(loadGuestWishlist(storage).map((p) => p._id)).toEqual(["1"]);
    clearGuestWishlist(storage);
    expect(storage.map.has(GUEST_WISHLIST_KEY)).toBe(false);
    expect(loadGuestWishlist(storage)).toEqual([]);
  });

  it("corrupt or wrong-version data loads as empty", () => {
    expect(parseGuestWishlist("not json")).toEqual([]);
    expect(parseGuestWishlist(JSON.stringify({ v: 99, items: [product("1")] }))).toEqual([]);
    expect(parseGuestWishlist(null)).toEqual([]);
  });
});
