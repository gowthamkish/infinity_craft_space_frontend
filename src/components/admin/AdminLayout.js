import Box from "@mui/material/Box";
import { Helmet } from "react-helmet-async";
import Header from "../Header";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout({ children }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "#fafaf9" }}>
      {/* Every admin screen is noindex. Robots-only Helmet (not SEOHead) so
          pages that set their own title keep it. */}
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {/* Top AppBar */}
      <Header />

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
