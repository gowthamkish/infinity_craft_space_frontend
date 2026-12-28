import { createSlice, createAsyncThunk, current, isDraft } from "@reduxjs/toolkit";
import api from "../api/axios";
import { baseApi } from "../app/baseApi";
import {
  loadGuestWishlist,
  saveGuestWishlist,
  clearGuestWishlist,
  toggleWishlistItem,
  sanitizeWishlistItems,
} from "../utils/guestWishlist";

// Guest wishlist: localStorage-backed, like the guest cart. On login the
// saved items merge into the account wishlist (dedupe server-side via the
// existing add endpoint) and the guest list is cleared. Logging out does
// NOT copy the account wishlist back to guest storage (privacy on shared
// devices) — guests simply start empty again.
const persist = (state) =>
  saveGuestWishlist(isDraft(state.items) ? current(state.items) : state.items);

export const mergeGuestWishlist = createAsyncThunk(
  "guestWishlist/merge",
  async (_, { getState, dispatch }) => {
    const items = getState().guestWishlist.items;
    if (!items.length || !getState().auth.user) return { merged: 0 };
    const remaining = [];
    let merged = 0;
    for (const item of items) {
      try {
        await api.post("/api/auth/wishlist", { productId: item._id });
        merged += 1;
      } catch (err) {
        const status = err?.response?.status;
        // 400/404 = product gone/invalid: drop it rather than retry forever.
        if (status !== 400 && status !== 404) remaining.push(item);
      }
    }
    dispatch(setGuestWishlist(remaining));
    if (merged > 0) {
      dispatch(baseApi.util.invalidateTags([{ type: "Wishlist", id: "LIST" }]));
    }
    return { merged, remaining: remaining.length };
  },
);

const guestWishlistSlice = createSlice({
  name: "guestWishlist",
  initialState: { items: loadGuestWishlist() },
  reducers: {
    toggleGuestWishlist: (state, action) => {
      state.items = toggleWishlistItem(state.items, action.payload).items;
      persist(state);
    },
    removeGuestWishlist: (state, action) => {
      state.items = state.items.filter((p) => p._id !== action.payload);
      persist(state);
    },
    setGuestWishlist: (state, action) => {
      state.items = sanitizeWishlistItems(action.payload);
      persist(state);
    },
    clearGuestWishlistItems: (state) => {
      state.items = [];
      clearGuestWishlist();
    },
  },
});

export const {
  toggleGuestWishlist,
  removeGuestWishlist,
  setGuestWishlist,
  clearGuestWishlistItems,
} = guestWishlistSlice.actions;
export default guestWishlistSlice.reducer;
