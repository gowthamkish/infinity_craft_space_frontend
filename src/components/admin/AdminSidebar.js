import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import useLogout from "../../hooks/useLogout";
import { ADMIN_NAV_ITEMS } from "./adminNav";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Avatar from "@mui/material/Avatar";
import {
  FiChevronLeft,
  FiChevronRight,
  FiLogOut,
  FiX,
  FiHome,
} from "react-icons/fi";

const PRIMARY = "#c2432b";
const PRIMARY_ALPHA = "rgba(210, 78, 51,0.12)";


/**
 * Desktop: fixed sidebar (variant="sidebar", collapsible).
 * Mobile/tablet (<900px, where AdminLayout hides the sidebar): the same
 * nav + user/logout footer rendered inside a drawer (variant="drawer")
 * so every admin section, back-to-store and logout stay reachable.
 */
export default function AdminSidebar({ variant = "sidebar", onNavigate, onClose } = {}) {
  const isDrawer = variant === "drawer";
  const [collapsedState, setCollapsed] = useState(false);
  const collapsed = isDrawer ? false : collapsedState;
  const user = useSelector((state) => state.auth.user);
  const handleLogout = useLogout();

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "A";

  const sidebarWidth = isDrawer ? "100%" : collapsed ? 64 : 240;

  return (
    <Box
      sx={{
        width: sidebarWidth,
        minWidth: sidebarWidth,
        height: "100%",
        bgcolor: "#ffffff",
        borderRight: "1px solid #e7e5e4",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transition: "width 280ms ease, min-width 280ms ease",
        flexShrink: 0,
      }}
    >
      {/* Logo + brand */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          px: collapsed ? 1 : 2,
          py: 1.5,
          borderBottom: "1px solid #e7e5e4",
          minHeight: 56,
        }}
      >
        {!collapsed && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, overflow: "hidden" }}>
            <img
              src="/ICS_Logo_160.jpeg" width="32" height="32"
              alt="ICS"
              style={{ height: 32, width: "auto", borderRadius: 6, flexShrink: 0 }}
            />
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 700,
                color: PRIMARY,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Infinity Craft
            </Typography>
          </Box>
        )}
        {collapsed && (
          <img
            src="/ICS_Logo_160.jpeg" width="32" height="32"
            alt="ICS"
            style={{ height: 32, width: "auto", borderRadius: 6 }}
          />
        )}
        <IconButton
          size="small"
          onClick={isDrawer ? onClose : () => setCollapsed((c) => !c)}
          sx={{
            ml: collapsed ? 0 : 0.5,
            color: "#57534e",
            flexShrink: 0,
            "&:hover": { bgcolor: PRIMARY_ALPHA, color: PRIMARY },
            ...(isDrawer ? { minWidth: 44, minHeight: 44 } : {}),
          }}
          aria-label={isDrawer ? "Close admin menu" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isDrawer ? <FiX size={20} /> : collapsed ? <FiChevronRight size={16} /> : <FiChevronLeft size={16} />}
        </IconButton>
      </Box>

      {/* Nav groups */}
      <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", py: 1, scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
        {ADMIN_NAV_ITEMS.map(({ section, links }) => (
          <Box key={section} sx={{ mb: 0.5 }}>
            {!collapsed && (
              <Typography
                variant="overline"
                sx={{
                  display: "block",
                  px: 2,
                  pt: 1.5,
                  pb: 0.5,
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "#a8a29e",
                  lineHeight: 1,
                }}
              >
                {section}
              </Typography>
            )}
            {collapsed && <Box sx={{ height: 8 }} />}
            <List dense disablePadding sx={{ px: 1 }}>
              {links.map(({ label, icon: Icon, to }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  end={to === "/admin/dashboard"}
                  style={{ textDecoration: "none" }}
                >
                  {({ isActive }) => (
                    <Tooltip title={collapsed ? label : ""} placement="right" arrow>
                      <ListItemButton
                        sx={{
                          borderRadius: "10px",
                          mb: 0.25,
                          px: collapsed ? 1 : 1.5,
                          py: 0.875,
                          justifyContent: collapsed ? "center" : "flex-start",
                          bgcolor: isActive ? PRIMARY_ALPHA : "transparent",
                          color: isActive ? PRIMARY : "#57534e",
                          "&:hover": {
                            bgcolor: PRIMARY_ALPHA,
                            color: PRIMARY,
                          },
                          transition: "background 150ms ease, color 150ms ease",
                          minHeight: isDrawer ? 48 : 40,
                        }}
                      >
                        <ListItemIcon
                          sx={{
                            minWidth: collapsed ? 0 : 32,
                            color: "inherit",
                            justifyContent: "center",
                          }}
                        >
                          <Icon size={16} />
                        </ListItemIcon>
                        {!collapsed && (
                          <ListItemText
                            primary={label}
                            primaryTypographyProps={{
                              fontSize: "0.8125rem",
                              fontWeight: isActive ? 700 : 500,
                              color: "inherit",
                              noWrap: true,
                            }}
                          />
                        )}
                      </ListItemButton>
                    </Tooltip>
                  )}
                </NavLink>
              ))}
            </List>
          </Box>
        ))}
      </Box>

      {isDrawer && (
        <Box sx={{ px: 2, pb: 1.5, display: "flex", flexDirection: "column", gap: 1 }}>
          <Box
            component={Link}
            to="/"
            onClick={onNavigate}
            sx={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 1,
              minHeight: 48, borderRadius: "12px", textDecoration: "none",
              border: "1px solid #EAD9C2", bgcolor: "#FAF3E7", color: "#3B2416",
              fontSize: "0.875rem", fontWeight: 600,
            }}
          >
            <FiHome size={16} /> Back to store
          </Box>
          <Box
            component="button"
            type="button"
            onClick={handleLogout}
            sx={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 1,
              minHeight: 48, borderRadius: "12px", cursor: "pointer",
              border: "1px solid rgba(194,67,43,0.45)", bgcolor: "#FFFDF8", color: "#9E3319",
              fontSize: "0.875rem", fontWeight: 700, fontFamily: "inherit",
            }}
          >
            <FiLogOut size={16} /> Logout
          </Box>
        </Box>
      )}

      {/* User info + logout */}
      <Divider sx={{ borderColor: "#e7e5e4" }} />
      <Box
        sx={{
          px: collapsed ? 1 : 2,
          py: 1.5,
          display: "flex",
          alignItems: "center",
          gap: collapsed ? 0 : 1.5,
          justifyContent: collapsed ? "center" : "flex-start",
        }}
      >
        <Avatar
          sx={{
            width: 32,
            height: 32,
            background: "linear-gradient(135deg, #c2432b, #b8412a)",
            fontSize: "0.75rem",
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {initials}
        </Avatar>
        {!collapsed && (
          <Box sx={{ flex: 1, overflow: "hidden" }}>
            <Typography variant="body2" sx={{ fontWeight: 600, color: "#1c1917", fontSize: "0.8rem", noWrap: true, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user?.name || "Admin"}
            </Typography>
            <Typography variant="caption" sx={{ color: "#a8a29e", fontSize: "0.7rem", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              Administrator
            </Typography>
          </Box>
        )}
        <Tooltip title="Logout" placement="right" arrow>
          <IconButton
            size="small"
            onClick={handleLogout}
            sx={{
              color: "#a8a29e",
              flexShrink: 0,
              ...(isDrawer ? { minWidth: 44, minHeight: 44 } : {}),
              "&:hover": { bgcolor: "rgba(220,38,38,0.08)", color: "#dc2626" },
            }}
            aria-label="Logout"
          >
            <FiLogOut size={15} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
