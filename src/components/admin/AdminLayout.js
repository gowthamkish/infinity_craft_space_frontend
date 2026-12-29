import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Drawer from "@mui/material/Drawer";
import { Helmet } from "react-helmet-async";
import { FiHome, FiLogOut, FiMenu } from "react-icons/fi";
import Header from "../Header";
import AdminSidebar from "./AdminSidebar";
import useLogout from "../../hooks/useLogout";

// Warm premium tokens (Phase A palette), inlined so this bar matches
// whether or not warmPremium.css has merged yet.
const CREAM = "#FAF3E7";
const CARD = "#FFFDF8";
const BROWN = "#3B2416";
const TERRA = "#C2432B";
const TERRA_DEEP = "#9E3319";
const BORDER = "#EAD9C2";

const barBtnSx = {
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const handleLogout = useLogout();

  // The drawer/bar exist only below md (900px), where the sidebar is
  // hidden. Close the drawer if the viewport grows past that (rotation,
  // resize) so it never strands over the desktop layout.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = (e) => { if (e.matches) setMenuOpen(false); };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "#fafaf9" }}>
      {/* Every admin screen is noindex. Robots-only Helmet (not SEOHead) so
          pages that set their own title keep it. */}
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {/* Top AppBar */}
      <Header />

      {/* Mobile/tablet admin bar (<900px): the sidebar — the only place
          admin nav and logout lived — is display:none there, and the
          header logout is desktop-only, so phones had logo + bell only.
          Menu opens the full admin nav drawer; Store and Logout are
          always one tap away. Desktop (>=900px) unchanged. */}
      <Box
        sx={{
          display: { xs: "flex", md: "none" },
          alignItems: "center",
          gap: 1,
          px: 2,
          py: 1,
          bgcolor: CREAM,
          borderBottom: `1px solid ${BORDER}`,
          position: "sticky",
          top: 60, // header toolbar height below md
          zIndex: 1100,
        }}
      >
        <Button
          onClick={() => setMenuOpen(true)}
          startIcon={<FiMenu size={18} />}
          aria-label="Open admin menu"
          aria-haspopup="true"
          aria-expanded={menuOpen}
          sx={{
            ...barBtnSx,
            bgcolor: CARD,
            color: BROWN,
            border: `1px solid ${BORDER}`,
            "&:hover": { bgcolor: CARD, borderColor: TERRA, color: TERRA_DEEP },
          }}
        >
          Menu
        </Button>
        <Box sx={{ flex: 1 }} />
        <Button
          component={Link}
          to="/"
          startIcon={<FiHome size={16} />}
          aria-label="Back to store"
          sx={{
            ...barBtnSx,
            bgcolor: CARD,
            color: BROWN,
            border: `1px solid ${BORDER}`,
            "&:hover": { bgcolor: CARD, borderColor: TERRA, color: TERRA_DEEP },
          }}
        >
          Store
        </Button>
        <Button
          onClick={() => setConfirmLogout(true)}
          startIcon={<FiLogOut size={16} />}
          aria-label="Logout"
          sx={{
            ...barBtnSx,
            fontWeight: 700,
            bgcolor: CARD,
            color: TERRA_DEEP,
            border: "1px solid rgba(194,67,43,0.45)",
            "&:hover": { bgcolor: "#FBE9DD", borderColor: TERRA },
          }}
        >
          Logout
        </Button>
      </Box>

      {/* Admin nav drawer (mobile/tablet): same sections, back-to-store
          and logout as the desktop sidebar. */}
      <Drawer
        anchor="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        sx={{ zIndex: 1300 }}
        PaperProps={{
          sx: {
            width: "min(85vw, 300px)",
            maxHeight: "100dvh",
            bgcolor: CARD,
          },
        }}
      >
        <Box component="nav" aria-label="Admin navigation" sx={{ height: "100%" }}>
          <AdminSidebar
            variant="drawer"
            onNavigate={() => setMenuOpen(false)}
            onClose={() => setMenuOpen(false)}
          />
        </Box>
      </Drawer>

      {/* Logout confirm — the bar button is thumb-reachable, so guard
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
            sx={{ ...barBtnSx, color: BROWN, border: `1px solid ${BORDER}`, bgcolor: CREAM }}
          >
            Cancel
          </Button>
          <Button
            onClick={() => { setConfirmLogout(false); handleLogout(); }}
            startIcon={<FiLogOut size={16} />}
            sx={{
              ...barBtnSx,
              fontWeight: 700,
              color: "#fff",
              bgcolor: TERRA,
              "&:hover": { bgcolor: TERRA_DEEP },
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
