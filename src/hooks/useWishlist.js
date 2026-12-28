import { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
} from "../services/accountApi";
import {
  toggleGuestWishlist,
  removeGuestWishlist,
} from "../features/guestWishlistSlice";
import { toggleWishlistItem } from "../utils/guestWishlist";

const idOf = (p) => (typeof p === "object" ? p?._id : p);

/**
 * Single wishlist interface for every heart surface.
 * Logged-in: account API (optimistic cache). Guest: localStorage-backed
 * guest wishlist (merged into the account on login) — hearts must never
 * bounce a guest to /login or fail silently.
 * toggle(product) resolves { added } and throws on failure/full so callers
 * can toast; remove(productId) likewise.
 */
export default function useWishlist() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((s) => !!s.auth.user);
  const guestItems = useSelector((s) => s.guestWishlist.items);
  const { data: accountWishlist, isLoading, isError } = useGetWishlistQuery(undefined, {
    skip: !isAuthenticated,
  });
  const [addToWishlist] = useAddToWishlistMutation();
  const [removeFromWishlist] = useRemoveFromWishlistMutation();

  const items = isAuthenticated ? accountWishlist || [] : guestItems;
  const ids = useMemo(() => new Set(items.map(idOf)), [items]);
  const isWishlisted = useCallback((productId) => ids.has(productId), [ids]);

  const toggle = useCallback(
    async (product) => {
      if (!product?._id) throw new Error("Invalid product");
      if (!isAuthenticated) {
        const result = toggleWishlistItem(guestItems, product);
        if (result.invalid) throw new Error("Invalid product");
        if (result.full) throw new Error("Wishlist is full (50 items)");
        dispatch(toggleGuestWishlist(product));
        return { added: result.added, guest: true };
      }
      if (ids.has(product._id)) {
        await removeFromWishlist(product._id).unwrap();
        return { added: false };
      }
      await addToWishlist({ product }).unwrap();
      return { added: true };
    },
    [dispatch, guestItems, ids, isAuthenticated, addToWishlist, removeFromWishlist],
  );

  const remove = useCallback(
    async (productId) => {
      if (!isAuthenticated) {
        dispatch(removeGuestWishlist(productId));
        return;
      }
      await removeFromWishlist(productId).unwrap();
    },
    [dispatch, isAuthenticated, removeFromWishlist],
  );

  return {
    items,
    ids,
    count: items.length,
    isWishlisted,
    toggle,
    remove,
    isAuthenticated,
    isLoading: isAuthenticated && isLoading,
    isError: isAuthenticated && isError,
  };
}
