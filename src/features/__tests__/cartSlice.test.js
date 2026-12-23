import { describe, it, expect } from "vitest";
import reducer, {
  addToCart,
  removeFromCart,
  updateCartItemQuantity,
  mergeGuestCart,
  clearCart,
} from "../cartSlice";

const product = { _id: "p1", name: "Hoop", price: 500 };
const empty = { items: [], loading: false, syncing: false, error: null, lastSyncedAt: null };

describe("cartSlice reducers", () => {
  it("adds items and accumulates quantity/total", () => {
    let state = reducer(empty, addToCart({ product, quantity: 1 }));
    state = reducer(state, addToCart({ product, quantity: 2 }));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(3);
    expect(state.items[0].totalPrice).toBe(1500);
  });
  it("keeps string-size variants as separate lines", () => {
    let state = reducer(empty, addToCart({ product, quantity: 1, selectedStringSize: 12 }));
    state = reducer(state, addToCart({ product, quantity: 1, selectedStringSize: 16 }));
    expect(state.items).toHaveLength(2);
  });
  it("decrements and removes at zero", () => {
    let state = reducer(empty, addToCart({ product, quantity: 1 }));
    state = reducer(state, removeFromCart({ product }));
    expect(state.items).toHaveLength(0);
  });
  it("updates quantity and removes on zero", () => {
    let state = reducer(empty, addToCart({ product, quantity: 1 }));
    state = reducer(state, updateCartItemQuantity({ productId: "p1", quantity: 4 }));
    expect(state.items[0].totalPrice).toBe(2000);
    state = reducer(state, updateCartItemQuantity({ productId: "p1", quantity: 0 }));
    expect(state.items).toHaveLength(0);
  });
  it("merges guest cart quantities into existing lines", () => {
    let state = reducer(empty, addToCart({ product, quantity: 1 }));
    state = reducer(state, mergeGuestCart([{ product, quantity: 2, totalPrice: 1000 }]));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(3);
    expect(reducer(state, clearCart()).items).toHaveLength(0);
  });
});
