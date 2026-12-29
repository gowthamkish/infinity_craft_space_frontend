import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  fetchUserCart,
  mergeGuestCart,
  syncCartToBackend,
} from "../features/cartSlice";

/**
 * Shared finish-line for every sign-in method (password, Google web,
 * Google app exchange): merge the guest cart, stamp the login time and
 * navigate. Guest wishlist merging is handled by the store listener on
 * the auth fulfilled actions.
 */
export default function usePostLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const guestCartItems = useSelector((state) => state.cart.items);

  return useCallback(
    async (data, preLoginCart) => {
      const cart = preLoginCart || [...guestCartItems];
      try {
        sessionStorage.setItem("authLoginTime", String(Date.now()));
      } catch {
        /* ignore */
      }
      await dispatch(fetchUserCart());
      if (cart.length > 0) {
        dispatch(mergeGuestCart(cart));
        dispatch(syncCartToBackend());
      }
      const redirect = localStorage.getItem("redirectAfterLogin");
      if (data?.user?.isAdmin) {
        navigate("/admin/dashboard");
      } else if (redirect) {
        localStorage.removeItem("redirectAfterLogin");
        navigate(redirect);
      } else {
        navigate("/products");
      }
    },
    [dispatch, navigate, guestCartItems],
  );
}
