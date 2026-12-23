import { describe, it, expect } from "vitest";
import {
  GUEST_CART_KEY,
  MAX_GUEST_CART_ITEMS,
  MAX_GUEST_CART_QTY,
  sanitizeCartItem,
  sanitizeCartItems,
  serializeGuestCart,
  parseGuestCart,
  loadGuestCart,
  saveGuestCart,
  clearGuestCart,
} from "../guestCart";

const product = {
  _id: "p1",
  name: "Embroidery Hoop",
  price: 499,
  slug: "embroidery-hoop",
  category: "Hoops",
  isCustomizable: true,
  stock: 5,
  weightInGrams: 250,
  images: [{ url: "https://img.example/hoop.jpg" }, { url: "https://img.example/2.jpg" }],
  // fields that must NOT be persisted
  costPrice: 120,
  supplierNotes: "secret",
  __v: 3,
};

const fakeStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
};

describe("guestCart sanitisation", () => {
  it("whitelists product fields and recomputes totalPrice", () => {
    const line = sanitizeCartItem({ product, quantity: 2, totalPrice: 1 });
    expect(line.quantity).toBe(2);
    expect(line.totalPrice).toBe(998);
    expect(line.product).toMatchObject({
      _id: "p1",
      name: "Embroidery Hoop",
      price: 499,
      isCustomizable: true,
      weightInGrams: 250,
      images: [{ url: "https://img.example/hoop.jpg" }],
    });
    expect(line.product.costPrice).toBeUndefined();
    expect(line.product.supplierNotes).toBeUndefined();
  });

  it("keeps customNote and size selections, truncating long notes", () => {
    const line = sanitizeCartItem({
      product,
      quantity: 1,
      customNote: "x".repeat(500),
      selectedStringSize: 12,
      selectedHoopSize: "8 inch",
    });
    expect(line.customNote).toHaveLength(300);
    expect(line.selectedStringSize).toBe(12);
    expect(line.selectedHoopSize).toBe("8 inch");
  });

  it("rejects invalid lines", () => {
    expect(sanitizeCartItem(null)).toBeNull();
    expect(sanitizeCartItem({ quantity: 1 })).toBeNull();
    expect(sanitizeCartItem({ product: { name: "x", price: 10 }, quantity: 1 })).toBeNull();
    expect(sanitizeCartItem({ product: { _id: "p", price: -5 }, quantity: 1 })).toBeNull();
    expect(sanitizeCartItem({ product: { _id: "p", price: "10" }, quantity: 1 })).toBeNull();
    expect(sanitizeCartItem({ product, quantity: 0 })).toBeNull();
    expect(sanitizeCartItem({ product, quantity: "abc" })).toBeNull();
  });

  it("caps quantity and merges duplicate lines (size variants stay separate)", () => {
    const items = sanitizeCartItems([
      { product, quantity: MAX_GUEST_CART_QTY + 50 },
      { product, quantity: 3 },
      { product, quantity: 1, selectedStringSize: 12 },
      { product, quantity: 2, selectedStringSize: 12 },
      "garbage",
      null,
    ]);
    expect(items).toHaveLength(2);
    expect(items[0].quantity).toBe(MAX_GUEST_CART_QTY);
    expect(items[1].quantity).toBe(3);
    expect(items[1].selectedStringSize).toBe(12);
  });

  it("caps the number of distinct lines", () => {
    const many = Array.from({ length: MAX_GUEST_CART_ITEMS + 10 }, (_, i) => ({
      product: { _id: `p${i}`, name: `P${i}`, price: 10 },
      quantity: 1,
    }));
    expect(sanitizeCartItems(many)).toHaveLength(MAX_GUEST_CART_ITEMS);
  });
});

describe("guestCart (de)serialisation", () => {
  it("round-trips through serialize/parse", () => {
    const raw = serializeGuestCart([{ product, quantity: 2, customNote: "For Amma" }]);
    const parsed = parseGuestCart(raw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ quantity: 2, customNote: "For Amma" });
    expect(parsed[0].product._id).toBe("p1");
  });

  it("returns [] for corrupt, wrong-version, or malformed payloads", () => {
    expect(parseGuestCart(null)).toEqual([]);
    expect(parseGuestCart("")).toEqual([]);
    expect(parseGuestCart("not json {")).toEqual([]);
    expect(parseGuestCart(JSON.stringify({ v: 999, items: [{ product, quantity: 1 }] }))).toEqual([]);
    expect(parseGuestCart(JSON.stringify({ v: 1, items: "nope" }))).toEqual([]);
    expect(parseGuestCart(JSON.stringify([{ product, quantity: 1 }]))).toEqual([]);
    expect(parseGuestCart(JSON.stringify({ v: 1, items: [{ bogus: true }] }))).toEqual([]);
  });
});

describe("guestCart storage helpers", () => {
  it("saves, loads and clears via the versioned key", () => {
    const storage = fakeStorage();
    saveGuestCart([{ product, quantity: 1 }], storage);
    expect(storage.map.has(GUEST_CART_KEY)).toBe(true);
    expect(loadGuestCart(storage)).toHaveLength(1);
    clearGuestCart(storage);
    expect(loadGuestCart(storage)).toEqual([]);
  });

  it("saving an empty cart removes the key", () => {
    const storage = fakeStorage();
    saveGuestCart([{ product, quantity: 1 }], storage);
    saveGuestCart([], storage);
    expect(storage.map.has(GUEST_CART_KEY)).toBe(false);
  });

  it("never throws when storage is missing or hostile", () => {
    const hostile = {
      getItem: () => { throw new Error("denied"); },
      setItem: () => { throw new Error("quota"); },
      removeItem: () => { throw new Error("denied"); },
    };
    expect(loadGuestCart(hostile)).toEqual([]);
    expect(() => saveGuestCart([{ product, quantity: 1 }], hostile)).not.toThrow();
    expect(() => clearGuestCart(hostile)).not.toThrow();
    expect(loadGuestCart(null)).toEqual([]);
  });
});
