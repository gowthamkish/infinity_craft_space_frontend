import { useDispatch, useSelector } from "react-redux";
import { logout } from "../features/authSlice";
import { clearCart, syncCartToBackend } from "../features/cartSlice";
import { useGetUnreadCountQuery } from "../services/adminApi";
import { Link, useNavigate, useLocation } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import Divider from "@mui/material/Divider";
import Badge from "@mui/material/Badge";
import {
  FiLogOut,
  FiShoppingCart,
  FiUser,
  FiHome,
  FiPackage,
  FiMenu,
  FiX,
  FiBell,
  FiBookOpen,
  FiSearch,
} from "react-icons/fi";
import { useEffect, useRef, useState } from "react";
import api from "../api/axios";

const NAV_LINKS = [
  { path: "/", label: "Home", icon: FiHome, showWhen: "always" },
  { path: "/products", label: "Products", icon: FiShoppingCart, showWhen: "always" },
  { path: "/blog", label: "Stories", icon: FiBookOpen, showWhen: "always" },
  { path: "/orders", label: "My Orders", icon: FiPackage, showWhen: "auth" },
  { path: "/account", label: "My Account", icon: FiUser, showWhen: "auth" },
];

// Maroon & Teal theme (tokens live in styles/ember.css)
const NAV_BG = "rgba(247, 244, 238, 0.82)";
const ACCENT = "#5e1420";                       // active link text
const ACCENT_BG = "rgba(155, 44, 61, 0.10)";
const TEXT = "#232420";
const TEXT_2 = "#5b5d58";
const BORDER = "rgba(20, 24, 30, 0.10)";
const BORDER_STRONG = "rgba(20, 24, 30, 0.18)";
const MAROON_GRAD = "linear-gradient(135deg, #7b1e2b, #6d1a27)";
const HEAD_FONT = '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
// Mobile-only sx scope (<=768px); desktop styles stay byte-identical.
const MQ_MOBILE = "@media (max-width:768px)";

function Header({ onAdminLogoutRequest } = {}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  const isAuthenticated = useSelector((state) => !!state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Admin notification badge: polled every 30s (paused while the tab is hidden),
  // refreshed on window focus, and updated optimistically when a notification is read.
  const { data: unreadCount = 0 } = useGetUnreadCountQuery(undefined, {
    skip: !user?.isAdmin,
    pollingInterval: 30000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  });

  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleLogout = async () => {
    try { await dispatch(syncCartToBackend()); } catch { /* ignore */ }
    try { await api.post("/api/auth/logout"); } catch { /* proceed */ }
    dispatch(logout()); // also wipes the RTK Query cache (store listener)
    dispatch(clearCart());
    localStorage.removeItem("redirectAfterLogin");
    navigate("/login");
  };

  // Guests can view their cart and check out — never bounce them to login here.
  // Mobile has a dedicated cart screen (Phase 1); desktop keeps its
  // long-standing behaviour of going straight to checkout review.
  const handleCartClick = () =>
    navigate(
      typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches
        ? "/cart"
        : "/checkout",
    );

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawerOpen]);

  // Drawer is tablet-only now; never leave it open on a phone viewport
  // (e.g. after rotation/resize from tablet width).
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = (e) => { if (e.matches) setDrawerOpen(false); };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const visibleLinks = NAV_LINKS.filter((link) => {
    if (user?.isAdmin) return false;
    if (link.showWhen === "auth" && !isAuthenticated) return false;
    return true;
  });

  const isActive = (path) => location.pathname === path;

  const navLinkSx = (path) => ({
    color: isActive(path) ? ACCENT : TEXT_2,
    fontWeight: isActive(path) ? 600 : 500,
    fontSize: "0.9rem",
    gap: 0.75,
    px: 1.75,
    py: 1,
    borderRadius: "10px",
    background: isActive(path) ? ACCENT_BG : "transparent",
    textTransform: "none",
    minWidth: 0,
    "&:hover": {
      background: ACCENT_BG,
      color: ACCENT,
    },
    transition: "all 0.2s ease",
  });

  const iconBtnSx = {
    color: TEXT_2,
    background: "#fffdf9",
    border: `1px solid ${BORDER}`,
    borderRadius: "10px",
    p: "9px",
    // 20px icon + 9px padding + border = 40px; grow tap area to 44px on phones
    [MQ_MOBILE]: { minWidth: 44, minHeight: 44 },
    "&:hover": {
      background: "#fffdf9",
      color: ACCENT,
      borderColor: "#9b2c3d",
      transform: "translateY(-1px)",
    },
    transition: "all 0.2s ease",
  };

  return (
    <>
      <AppBar
        className="wp-header"
        position="sticky"
        elevation={0}
        sx={{
          background: NAV_BG,
          color: TEXT,
          backdropFilter: "blur(16px) saturate(160%)",
          WebkitBackdropFilter: "blur(16px) saturate(160%)",
          borderRadius: 0,
          borderBottom: `1px solid ${BORDER}`,
          boxShadow: "0 8px 30px rgba(35, 36, 32, 0.06)",
          zIndex: 1200,
        }}
      >
        <Toolbar disableGutters sx={{ width: "100%", maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, minHeight: { xs: 60, md: 68 }, gap: 1 }}>

          {/* Hamburger — tablet only. Phones (<=768px) use the bottom nav
              as primary navigation, so the sidebar/drawer was removed
              there (2026-12-28); desktop has inline nav links. */}
          <IconButton
            sx={{
              ...iconBtnSx,
              display: "none",
              "@media (min-width:769px) and (max-width:1199.95px)": { display: "flex" },
              mr: 1,
            }}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
          >
            <FiMenu size={20} />
          </IconButton>

          {/* Brand */}
          <Box
            component={Link}
            to={user?.isAdmin ? "/admin/dashboard" : "/"}
            aria-label={user?.isAdmin ? "Infinity Craft Space admin dashboard" : "Infinity Craft Space — home"}
            sx={{
              display: "flex", alignItems: "center", gap: 1,
              textDecoration: "none", p: 0,
              flexShrink: 0, mr: { xs: "auto", lg: 3 },
              [MQ_MOBILE]: { minHeight: 44, pr: 1 },
            }}
          >
            <img src="/ICS_Logo_160.jpeg" width="38" height="38" alt="Infinity Craft Space"
              style={{ height: 38, width: "auto", objectFit: "contain", borderRadius: 8 }} />
            <Box component="span"
              sx={{
                display: { xs: "none", sm: "block" },
                fontWeight: 700, fontSize: { sm: "1rem", md: "1.1rem" },
                fontFamily: HEAD_FONT, letterSpacing: "0",
                background: "linear-gradient(135deg, #c65d6e, #7b1e2b)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                whiteSpace: "nowrap",
              }}
            >
              InfinityCraftSpace
            </Box>
          </Box>

          {/* Desktop nav links */}
          <Box component="nav" aria-label="Main navigation"
            sx={{ display: { xs: "none", lg: "flex" }, alignItems: "center", gap: 0.5, flex: 1 }}
          >
            {visibleLinks.map(({ path, label, icon: Icon }) => (
              <Button key={path} component={Link} to={path} sx={navLinkSx(path)}
                aria-current={isActive(path) ? "page" : undefined}
                startIcon={<Icon size={15} />}>
                {label}
              </Button>
            ))}
          </Box>

          {/* Spacer on desktop if no links (admin) */}
          {visibleLinks.length === 0 && <Box sx={{ flex: 1, display: { xs: "none", lg: "block" } }} />}

          {/* Actions */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: { xs: 0, lg: "auto" } }}>

            {/* Search — mobile/tablet (desktop nav + listing search cover lg+) */}
            {!user?.isAdmin && (
              <IconButton sx={{ ...iconBtnSx, display: { xs: "flex", lg: "none" } }}
                onClick={() => navigate("/products?focus=search")}
                aria-label="Search products">
                <FiSearch size={20} />
              </IconButton>
            )}

            {/* Cart */}
            {!user?.isAdmin && (
              <IconButton sx={iconBtnSx} onClick={handleCartClick}
                aria-label={`Cart${totalCartItems > 0 ? `, ${totalCartItems} items` : ""}`}>
                <Badge badgeContent={totalCartItems || null} color="error"
                  sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", minWidth: 16, height: 16, p: 0, [MQ_MOBILE]: { fontSize: "0.6875rem", minWidth: 18, height: 18 } } }}>
                  <FiShoppingCart size={20} />
                </Badge>
              </IconButton>
            )}

            {/* Notifications (admin) */}
            {user?.isAdmin && (
              <IconButton sx={iconBtnSx} onClick={() => navigate("/admin/notifications")}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}>
                <Badge badgeContent={unreadCount || null} color="error"
                  sx={{ "& .MuiBadge-badge": { fontSize: "0.65rem", minWidth: 16, height: 16, p: 0, [MQ_MOBILE]: { fontSize: "0.6875rem", minWidth: 18, height: 18 } } }}>
                  <FiBell size={18} />
                </Badge>
              </IconButton>
            )}

            {/* Admin logout — icon only, flex end next to the bell.
                Below md (900px) the admin sidebar is hidden and the
                labelled Logout button below is desktop-only, so this
                is the only logout on phones/tablets in admin. Only
                rendered when AdminLayout supplies the handler (it owns
                the confirmation dialog); storefront header unchanged. */}
            {user?.isAdmin && onAdminLogoutRequest && (
              <IconButton
                onClick={onAdminLogoutRequest}
                aria-label="Logout"
                sx={{
                  ...iconBtnSx,
                  display: { xs: "flex", md: "none" },
                  minWidth: 44,
                  minHeight: 44,
                  background: "#FFFDF8",
                  color: "#5e1420",
                  border: "1px solid rgba(123, 30, 43,0.45)",
                  "&:hover": { background: "#f7e6e4", color: "#5e1420", borderColor: "#7b1e2b" },
                }}
              >
                <FiLogOut size={18} />
              </IconButton>
            )}

            {/* Auth buttons — desktop */}
            {isAuthenticated ? (
              <Button
                onClick={handleLogout}
                startIcon={<FiLogOut size={15} />}
                sx={{
                  ...iconBtnSx, display: { xs: "none", lg: "inline-flex" },
                  gap: 0.75, px: 1.75, py: 1, fontSize: "0.875rem",
                  textTransform: "none", fontWeight: 600,
                }}
              >
                Logout
              </Button>
            ) : (
              <Box sx={{ display: { xs: "none", lg: "flex" }, gap: 1 }}>
                <Button onClick={() => navigate("/login")}
                  sx={{
                    color: TEXT, border: `1px solid ${BORDER_STRONG}`, background: "#fffdf9",
                    borderRadius: "10px", textTransform: "none", fontWeight: 600,
                    fontSize: "0.875rem", px: 2.25,
                    "&:hover": { borderColor: "#9b2c3d", color: ACCENT, background: "#fffdf9" },
                  }}>
                  Login
                </Button>
                <Button onClick={() => navigate("/register")}
                  sx={{
                    background: MAROON_GRAD,
                    color: "#fff", borderRadius: "10px", textTransform: "none",
                    fontWeight: 600, fontSize: "0.875rem", px: 2.25, border: "none",
                    boxShadow: "0 8px 22px rgba(155, 44, 61,0.32)",
                    "&:hover": { background: MAROON_GRAD, boxShadow: "0 12px 28px rgba(155, 44, 61,0.45)", transform: "translateY(-1px)" },
                  }}>
                  Sign Up
                </Button>
              </Box>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            // Never full-bleed on phones: 85vw cap, 320px max
            width: { xs: "min(85vw, 320px)", sm: 300 },
            [MQ_MOBILE]: { maxWidth: "85vw", maxHeight: "100dvh" },
            background: "#f7f4ee",
            color: TEXT,
          },
        }}
      >
        {/* Drawer header */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2, py: 1.5, borderBottom: `1px solid ${BORDER}` }}>
          <Box component={Link} to={user?.isAdmin ? "/admin/dashboard" : "/"} onClick={() => setDrawerOpen(false)}
            aria-label="Go to homepage"
            sx={{ display: "flex", alignItems: "center", gap: 1, textDecoration: "none", p: 0, [MQ_MOBILE]: { minHeight: 44 } }}>
            <img src="/ICS_Logo_160.jpeg" width="36" height="36" alt="Infinity Craft Space"
              style={{ height: 36, width: "auto", objectFit: "contain", borderRadius: 8 }} />
            <Box component="span"
              sx={{ fontWeight: 700, fontSize: "1rem", fontFamily: HEAD_FONT, letterSpacing: "0", background: "linear-gradient(135deg, #c65d6e, #7b1e2b)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              InfinityCraftSpace
            </Box>
          </Box>
          <IconButton onClick={() => setDrawerOpen(false)} aria-label="Close menu"
            sx={{ color: TEXT, "&:hover": { background: ACCENT_BG }, [MQ_MOBILE]: { minWidth: 44, minHeight: 44 } }}>
            <FiX size={22} />
          </IconButton>
        </Box>

        {/* Drawer nav links */}
        <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 0.5 }}>
          {visibleLinks.map(({ path, label, icon: Icon }) => (
            <Box key={path} component={Link} to={path}
              aria-current={isActive(path) ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
              sx={{
                display: "flex", alignItems: "center", gap: 1.5,
                background: isActive(path) ? ACCENT_BG : "transparent",
                color: isActive(path) ? ACCENT : TEXT_2,
                borderRadius: "8px", px: 2, py: 1.5, textDecoration: "none", boxSizing: "border-box",
                fontWeight: isActive(path) ? 600 : 500,
                fontSize: "1rem", width: "100%", textAlign: "left",
                [MQ_MOBILE]: { minHeight: 48 },
                transition: "all 0.15s ease",
                "&:hover": { background: ACCENT_BG, color: ACCENT },
              }}
            >
              <Icon size={19} />
              {label}
            </Box>
          ))}
        </Box>

        <Divider sx={{ borderColor: BORDER, mx: 2 }} />

        {/* Drawer auth */}
        <Box sx={{ p: 2, mt: "auto", display: "flex", flexDirection: "column", gap: 1,
          [MQ_MOBILE]: { pb: "max(16px, env(safe-area-inset-bottom))",
            "& > button": { minHeight: 48 } } }}>
          {isAuthenticated ? (
            <Box component="button"
              onClick={() => { handleLogout(); setDrawerOpen(false); }}
              sx={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 1,
                border: `1px solid ${BORDER_STRONG}`, borderRadius: "10px",
                background: "#fffdf9", color: TEXT, px: 2, py: 1.5,
                cursor: "pointer", fontWeight: 500, fontSize: "1rem", width: "100%",
                "&:hover": { borderColor: "#9b2c3d", color: ACCENT },
                transition: "all 0.15s ease",
              }}
            >
              <FiLogOut size={16} /> Logout
            </Box>
          ) : (
            <>
              <Box component="button" onClick={() => { navigate("/login"); setDrawerOpen(false); }}
                sx={{ border: `1px solid ${BORDER_STRONG}`, borderRadius: "10px", background: "#fffdf9", color: TEXT, px: 2, py: 1.5, cursor: "pointer", fontWeight: 600, fontSize: "1rem", width: "100%", transition: "all 0.15s ease", "&:hover": { borderColor: "#9b2c3d", color: ACCENT } }}>
                Login
              </Box>
              <Box component="button" onClick={() => { navigate("/register"); setDrawerOpen(false); }}
                sx={{ background: MAROON_GRAD, borderRadius: "10px", border: "none", color: "white", px: 2, py: 1.5, cursor: "pointer", fontWeight: 600, fontSize: "1rem", width: "100%", boxShadow: "0 8px 22px rgba(155, 44, 61,0.32)", transition: "all 0.15s ease", "&:hover": { boxShadow: "0 12px 28px rgba(155, 44, 61,0.45)" } }}>
                Sign Up
              </Box>
            </>
          )}
        </Box>
      </Drawer>
    </>
  );
}

export default Header;
