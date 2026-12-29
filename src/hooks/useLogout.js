import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logout } from "../features/authSlice";
import { clearCart, syncCartToBackend } from "../features/cartSlice";
import api from "../api/axios";

/**
 * Single logout path shared by Header, Account and the admin surfaces
 * (desktop sidebar + mobile admin header icon): sync the cart, tell the
 * backend (revokes the refresh token), clear local auth/cart state,
 * then land on /login. Every step is best-effort — a network failure
 * must never trap the user in a signed-in UI.
 */
export default function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return async () => {
    try { await dispatch(syncCartToBackend()); } catch { /* ignore */ }
    try { await api.post("/api/auth/logout"); } catch { /* proceed */ }
    dispatch(logout()); // also wipes the RTK Query cache (store listener)
    dispatch(clearCart());
    try { localStorage.removeItem("redirectAfterLogin"); } catch { /* ignore */ }
    navigate("/login");
  };
}
