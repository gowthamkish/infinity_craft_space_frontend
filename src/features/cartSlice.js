import { createSlice, createAsyncThunk, current, isDraft } from "@reduxjs/toolkit";
import api from "../api/axios";
import { loginUser, register, fetchCurrentUser, logout, autoLogout } from "./authSlice";
import { loadGuestCart, saveGuestCart, clearGuestCart } from "../utils/guestCart";

// ── Guest cart persistence ───────────────────────────────────────────────────
// Guests have no backend cart, so their lines persist to localStorage and are
// rehydrated on load. Once a user is authenticated the backend cart is the
// source of truth: we stop persisting and drop the stored guest snapshot
// (Login.js merges the in-memory guest lines into the account cart first).
// Auth state isn't known at module load (session restore is async), so we
// start in guest mode and flip when an auth thunk resolves / on logout.
let guestMode = true;

const persistGuestCart = (state) => {
  if (!guestMode) return;
  // state.items is a draft after in-place edits, a plain array after
  // filter-reassignment — current() only accepts drafts.
  saveGuestCart(isDraft(state.items) ? current(state.items) : state.items);
};

const becomeAuthenticated = () => {
  guestMode = false;
  clearGuestCart();
};

// Async thunk to fetch user's cart from backend
export const fetchUserCart = createAsyncThunk(
  "cart/fetchUserCart",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      if (!auth.user?._id) {
        // Guest: no backend cart. Flag it so the reducer leaves the
        // (possibly rehydrated) guest cart untouched instead of wiping it.
        return { items: [], guest: true };
      }

      const response = await api.get("/api/cart/me");

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to fetch cart",
      );
    }
  },
);

// Async thunk to sync cart to backend with merge-on-conflict strategy.
// The server resolves any conflict by merging (max quantity per product) and
// returns the canonical cart, so we apply it directly — no extra fetch needed.
export const syncCartToBackend = createAsyncThunk(
  "cart/syncToBackend",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth, cart } = getState();
      if (!auth.user?._id) return;

      const res = await api.post("/api/cart/sync", {
        items: cart.items,
        clientUpdatedAt: cart.lastSyncedAt || null,
      });

      // Server always returns the resolved cart (merged or replaced).
      return { updatedAt: res.data.updatedAt, items: res.data.items || null };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || "Failed to sync cart");
    }
  },
);

// Optimistic add to cart: updates UI immediately, syncs to backend, reverts on failure.
// Guests skip the backend call (it would 401 and revert the add) — their cart
// lives in Redux + localStorage via the addToCart reducer.
export const optimisticAddToCart = createAsyncThunk(
  "cart/optimisticAdd",
  async ({ product, quantity = 1, selectedStringSize }, { dispatch, getState, rejectWithValue }) => {
    dispatch(addToCart({ product, quantity, selectedStringSize }));
    if (!getState().auth.user?._id) {
      return { success: true, guest: true };
    }
    try {
      await api.post("/api/cart/add", { productId: product._id, quantity, stringSize: selectedStringSize });
      return { success: true };
    } catch (error) {
      dispatch(revertCartItem({ product, quantity, selectedStringSize }));
      return rejectWithValue(error.response?.data?.error || "Failed to add to cart");
    }
  },
);

// Async thunk to clear cart on backend
export const clearCartOnBackend = createAsyncThunk(
  "cart/clearOnBackend",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      if (!auth.user?._id) {
        return;
      }

      await api.delete("/api/cart/me");

      return { success: true };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || "Failed to clear cart",
      );
    }
  },
);

// A cart line is identified by product + chosen string length (null for ordinary products)
const sameLine = (item, productId, stringSize) =>
  item.product._id === productId && (item.selectedStringSize ?? null) === (stringSize ?? null);

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    // Rehydrate the persisted guest cart; replaced by the backend cart
    // (fetchUserCart) once a logged-in session is restored.
    items: loadGuestCart(),
    loading: false,
    syncing: false,
    error: null,
    lastSyncedAt: null, // ISO string — used for last-write-wins cart conflict detection
  },
  reducers: {
    addToCart: (state, action) => {
      // For string products the caller passes `product` already priced for the chosen length
      const { product, quantity, customNote, selectedHoopSize, selectedStringSize } = action.payload;
      const existing = state.items.find(
        (item) =>
          sameLine(item, product._id, selectedStringSize) &&
          (item.selectedHoopSize ?? null) === (selectedHoopSize ?? null),
      );
      if (existing) {
        existing.quantity += quantity;
        existing.totalPrice = existing.quantity * existing.product.price;
        if (customNote) existing.customNote = customNote;
      } else {
        state.items.push({
          product,
          quantity,
          totalPrice: product.price * quantity,
          ...(customNote ? { customNote } : {}),
          ...(selectedHoopSize != null ? { selectedHoopSize } : {}),
          ...(selectedStringSize != null ? { selectedStringSize } : {}),
        });
      }
      persistGuestCart(state);
    },

    removeFromCart: (state, action) => {
      const productId = action.payload.product._id;
      const stringSize = action.payload.selectedStringSize;
      const existing = state.items.find((item) => sameLine(item, productId, stringSize));
      if (existing) {
        if (existing.quantity > 1) {
          existing.quantity -= 1;
          existing.totalPrice = existing.quantity * existing.product.price;
        } else {
          state.items = state.items.filter((item) => !sameLine(item, productId, stringSize));
        }
      }
      persistGuestCart(state);
    },

    updateCartItemNote: (state, action) => {
      const { productId, customNote, stringSize } = action.payload;
      const existing = state.items.find((item) => sameLine(item, productId, stringSize));
      if (existing) {
        existing.customNote = customNote || undefined;
      }
      persistGuestCart(state);
    },

    updateCartItemQuantity: (state, action) => {
      const { productId, quantity, stringSize } = action.payload;
      const existing = state.items.find((item) => sameLine(item, productId, stringSize));
      if (existing) {
        if (quantity <= 0) {
          state.items = state.items.filter((item) => !sameLine(item, productId, stringSize));
        } else {
          existing.quantity = quantity;
          existing.totalPrice = existing.quantity * existing.product.price;
        }
      }
      persistGuestCart(state);
    },

    revertCartItem: (state, action) => {
      const { product, quantity, selectedStringSize } = action.payload;
      const existing = state.items.find((item) => sameLine(item, product._id, selectedStringSize));
      if (existing) {
        existing.quantity -= quantity;
        if (existing.quantity <= 0) {
          state.items = state.items.filter((item) => !sameLine(item, product._id, selectedStringSize));
        } else {
          existing.totalPrice = existing.quantity * existing.product.price;
        }
      }
      persistGuestCart(state);
    },

    removeItemCompletely: (state, action) => {
      // payload: productId, or { productId, stringSize } for sized string products
      const { productId, stringSize } =
        typeof action.payload === "object" ? action.payload : { productId: action.payload };
      state.items = state.items.filter((item) => !sameLine(item, productId, stringSize));
      persistGuestCart(state);
    },

    clearCart: (state) => {
      state.items = [];
      clearGuestCart();
    },

    mergeGuestCart: (state, action) => {
      const guestItems = action.payload;
      // Index cart items by product id once → O(n + m) merge instead of O(n·m)
      const lineKey = (item) => `${item.product._id}|${item.selectedStringSize ?? ""}`;
      const byId = new Map(state.items.map((item) => [lineKey(item), item]));
      guestItems.forEach((guestItem) => {
        const existing = byId.get(lineKey(guestItem));
        if (existing) {
          existing.quantity += guestItem.quantity;
          existing.totalPrice = existing.quantity * existing.product.price;
        } else {
          state.items.push(guestItem);
          // Register the draft so a repeated guest item merges into it
          byId.set(lineKey(guestItem), state.items[state.items.length - 1]);
        }
      });
      // Normally runs right after login (guestMode already false → no-op);
      // persists only if somehow still a guest.
      persistGuestCart(state);
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch user cart
      .addCase(fetchUserCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserCart.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload?.guest) return; // guest cart stays as-is
        becomeAuthenticated();
        state.items = action.payload.items || [];
      })
      .addCase(fetchUserCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Sync cart to backend
      .addCase(syncCartToBackend.pending, (state) => {
        state.syncing = true;
      })
      .addCase(syncCartToBackend.fulfilled, (state, action) => {
        state.syncing = false;
        if (!action.payload) return;
        becomeAuthenticated(); // backend now holds the canonical cart
        if (action.payload.updatedAt) {
          state.lastSyncedAt = action.payload.updatedAt;
        }
        // If the server merged carts (multi-tab conflict), apply the resolved
        // items so this tab converges to the same state as the server.
        if (action.payload.items) {
          state.items = action.payload.items;
        }
      })
      .addCase(syncCartToBackend.rejected, (state) => {
        state.syncing = false;
      })
      // Clear cart on backend
      .addCase(clearCartOnBackend.fulfilled, (state) => {
        state.items = [];
        clearGuestCart();
      })
      // Auth transitions flip guest-cart persistence on/off. Becoming
      // authenticated drops the stored guest snapshot (backend is truth;
      // Login.js merges in-memory guest lines before this matters). Logging
      // out re-enables persistence for whatever the guest does next — the
      // logout flow itself clears the cart, which also clears storage.
      .addCase(loginUser.fulfilled, () => becomeAuthenticated())
      .addCase(register.fulfilled, () => becomeAuthenticated())
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        if (action.payload?._id || action.payload?.id) becomeAuthenticated();
      })
      .addCase(logout, () => {
        guestMode = true;
      })
      .addCase(autoLogout, () => {
        guestMode = true;
      });
  },
});

export const {
  addToCart,
  removeFromCart,
  updateCartItemQuantity,
  updateCartItemNote,
  removeItemCompletely,
  revertCartItem,
  clearCart,
  mergeGuestCart,
} = cartSlice.actions;
export default cartSlice.reducer;
