import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { Helmet } from "react-helmet-async";
import { FiLogOut } from "react-icons/fi";
import Header from "../Header";
import AdminSidebar from "./AdminSidebar";
import useLogout from "../../hooks/useLogout";

// Warm premium tokens (Phase A palette), inlined so the dialog matches
// whether or not warmPremium.css has merged yet.
const CREAM = "#FAF3E7";
const CARD = "#FFFDF8";
const BROWN = "#3B2416";
const MAROON = "#7b1e2b";
const MAROON_DEEP = "#5e1420";
const BORDER = "#EAD9C2";

const dialogBtnSx = {
  minHeight: 44,
  px: 1.75,
  gap: 0.75,
  borderRadius: "12px",
  textTransform: "none",
  fontSize: "0.875rem",
  fontWeight: 600,
  whiteSpace: "nowrap",
  flexShrink: 0,
};

export default function AdminLayout({ children }) {
  const [confirmLogout, setConfirmLogout] = useState(false);
  const handleLogout = useLogout();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "#fafaf9" }}>
      {/* Every admin screen is noindex. Robots-only Helmet (not SEOHead) so
          pages that set their own title keep it. */}
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {/* Top AppBar. Below md (900px) the sidebar is hidden and the
          header Logout button is desktop-only, so Header shows a single
          logout icon button at the flex end, next to the bell
          (Gowtham's choice, 2026-12-29: no menu/store bar below the
          header). It asks AdminLayout to confirm before logging out.
          Admin section navigation on mobile relies on the dashboard
          Quick Actions. Desktop (>=900px) unchanged. */}
      <Header onAdminLogoutRequest={() => setConfirmLogout(true)} />

      {/* Logout confirm — the header icon is thumb-reachable, so guard
          against accidental taps. */}
      <Dialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        aria-labelledby="admin-logout-title"
        PaperProps={{ sx: { borderRadius: "16px", bgcolor: CARD, mx: 2 } }}
      >
        <DialogTitle id="admin-logout-title" sx={{ color: BROWN, fontWeight: 700, fontSize: "1.05rem" }}>
          Log out of admin?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ color: "#6E5540", fontSize: "0.875rem" }}>
            You will need to sign in again to manage the store.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setConfirmLogout(false)}
            sx={{ ...dialogBtnSx, color: BROWN, border: `1px solid ${BORDER}`, bgcolor: CREAM }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => { setConfirmLogout(false); handleLogout(); }}
            startIcon={<FiLogOut size={16} />}
            sx={{
              ...dialogBtnSx,
              fontWeight: 700,
              color: "#fff",
              bgcolor: MAROON,
              "&:hover": { bgcolor: MAROON_DEEP },
            }}
          >
            Logout
          </Button>
        </DialogActions>
      </Dialog>

      {/* Body: sidebar + content */}
      <Box sx={{ display: "flex", flex: 1 }}>
        {/* Sidebar — sticky so it stays in view while page scrolls */}
        <Box
          component="nav"
          aria-label="Admin navigation"
          sx={{
            position: "sticky",
            top: 0,
            height: "100vh",
            alignSelf: "flex-start",
            display: { xs: "none", md: "flex" },
            flexShrink: 0,
          }}
        >
          <AdminSidebar />
        </Box>

        {/* Main content */}
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          className="adm-main-content"
          sx={{
            flex: 1,
            minWidth: 0,
            maxWidth: "100%",
            overflowX: "clip",
            p: { xs: 2, sm: 3 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
