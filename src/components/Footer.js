import { Link, useLocation } from "react-router-dom";
import { useNewsletterSignup } from "../hooks/useNewsletterSignup";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import MuiLink from "@mui/material/Link";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import {
  FiMail,
  FiPhone,
  FiMapPin,
  FiShoppingBag,
  FiFileText,
  FiRefreshCcw,
  FiMessageCircle,
  FiTruck,
  FiShield,
  FiAward,
  FiInstagram,
  FiBookOpen,
} from "react-icons/fi";

const QUICK_LINKS = [
  { label: "Shop All Products",  to: "/products",            icon: FiShoppingBag  },
  { label: "Behind the Craft",   to: "/blog",                icon: FiBookOpen     },
  { label: "Return Policy",      to: "/return-policy",       icon: FiRefreshCcw   },
  { label: "Terms & Conditions", to: "/terms-and-conditions",icon: FiFileText     },
  { label: "Contact Us",         to: "/contact-us",          icon: FiMessageCircle},
  { label: "Privacy Policy",     to: "/privacy-policy",      icon: FiShield       },
];

const TRUST_ITEMS = [
  { icon: FiTruck,  label: "Pan-India Delivery", sub: "Shipping by distance", color: "#0c7a70" },
  { icon: FiShield, label: "Secure Payments", sub: "100% safe checkout",    color: "#9b2c3d" },
  { icon: FiAward,  label: "Quality Promise", sub: "Handmade with care", color: "#9b2c3d" },
];

const SOCIAL_LINKS = [
  { icon: FiInstagram, label: "Instagram", url: "https://www.instagram.com/infinity_craft_space/" },
];

const BUSINESS_HOURS = [
  { day: "Monday – Friday", time: "9 AM – 7 PM",  isOpen: true  },
  { day: "Saturday",        time: "10 AM – 5 PM", isOpen: true  },
  { day: "Sunday",          time: "Closed",        isOpen: false },
];

// Mobile-only sx scope (<=768px); desktop styles stay byte-identical.
const MQ_MOBILE = "@media (max-width:768px)";

const DARK_BG = "#0f1217";
const DARK_SURFACE = "#151a21";
const DARK_TEXT = "#f2efea";
const DARK_MUTED = "#9aa0ab";
const DARK_BORDER = "rgba(255,255,255,0.09)";

export default function Footer() {
  const location = useLocation();
  const newsletter = useNewsletterSignup("footer");
  if (location.pathname.startsWith("/admin")) return null;

  return (
    <Box component="footer" className="wp-footer">
      {/* ── Trust Bar ─────────────────────────────────────────────── */}
      <Paper
        className="wp-trust"
        elevation={0}
        sx={{ bgcolor: "#fffdf9", borderRadius: 0, borderTop: "1px solid rgba(20,24,30,0.10)", borderBottom: "1px solid rgba(20,24,30,0.10)" }}
      >
        <Box sx={{ maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 4, md: 6 }, py: { xs: 3, md: 4 } }}>
          <Grid container spacing={3} sx={{ justifyContent: "center" }}>
            {TRUST_ITEMS.map(({ icon: Icon, label, sub, color }) => (
              <Grid key={label} size={{ xs: 12, sm: 4 }}>
                <Stack
                  direction="row"
                  sx={{ alignItems: "center", gap: 2, justifyContent: { xs: "center", sm: "center" } }}
                  role="region"
                  aria-label={label}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 2,
                      bgcolor: `${color}18`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      color,
                    }}
                  >
                    <Icon size={22} />
                  </Box>
                  <Box>
                    <Typography variant="body2" className="wp-trust__label" sx={{ fontWeight: 700, color: "#3b2416", lineHeight: 1.3, fontSize: "0.9rem" }}>
                      {label}
                    </Typography>
                    <Typography variant="caption" className="wp-trust__sub" sx={{ color: "#6e5540", fontSize: "0.8rem", [MQ_MOBILE]: { fontSize: "0.8125rem" } }}>
                      {sub}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Paper>

      {/* ── Main Footer ───────────────────────────────────────────── */}
      <Box sx={{ bgcolor: DARK_BG }}>
        <Grid
          container
          spacing={{ xs: 5, md: 6 }}
          sx={{ maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 4, md: 6 }, pt: { xs: 5, md: 8 }, pb: { xs: 5, md: 7 } }}
        >
          {/* Brand column */}
          <Grid size={{ xs: 12, md: 4.5 }}>
            <Stack direction="row" sx={{ alignItems: "center", gap: 1.5, mb: 2 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: 2, overflow: "hidden", flexShrink: 0 }}>
                <img
                  src="/ICS_Logo_160.jpeg" width="40" height="40"
                  alt="Infinity Craft Space Logo"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  loading="lazy"
                />
              </Box>
              <Typography variant="body1" component="p" sx={{ color: "#fff", fontWeight: 700, fontSize: "1rem", m: 0 }}>
                Infinity Craft Space
              </Typography>
            </Stack>

            <Typography variant="body2" sx={{ color: DARK_MUTED, lineHeight: 1.8, mb: 3.5, maxWidth: 340, fontSize: "0.875rem" }}>
              Handmade &amp; customisable crafts and gifts — hair accessories, hoops, keychains, potli bags &amp; more.
            </Typography>

            {/* Contact */}
            <Typography variant="overline" sx={{ color: DARK_MUTED, fontSize: "0.65rem", letterSpacing: "0.1em", display: "block", mb: 1.5, [MQ_MOBILE]: { fontSize: "0.6875rem" } }}>
              Get In Touch
            </Typography>
            <Stack sx={{ gap: 1.25, mb: 3, [MQ_MOBILE]: { gap: 0.5 } }}>
              <MuiLink
                href="mailto:infinitycraftspacejsag@gmail.com"
                aria-label="Email us"
                sx={{
                  display: "flex", alignItems: "center", gap: 1,
                  color: DARK_MUTED, textDecoration: "none", fontSize: "0.8125rem",
                  "&:hover": { color: "#c65d6e" }, transition: "color 150ms ease",
                  [MQ_MOBILE]: { minHeight: 44, minWidth: 0, overflowWrap: "anywhere" },
                }}
              >
                <FiMail size={15} style={{ flexShrink: 0 }} />
                infinitycraftspacejsag@gmail.com
              </MuiLink>
              <MuiLink
                href="tel:+918925083167"
                aria-label="Call us"
                sx={{
                  display: "flex", alignItems: "center", gap: 1,
                  color: DARK_MUTED, textDecoration: "none", fontSize: "0.8125rem",
                  "&:hover": { color: "#c65d6e" }, transition: "color 150ms ease",
                  [MQ_MOBILE]: { minHeight: 44 },
                }}
              >
                <FiPhone size={15} style={{ flexShrink: 0 }} />
                +91 (892) 508-3167
              </MuiLink>
              <Stack direction="row" sx={{ alignItems: "flex-start", gap: 1, [MQ_MOBILE]: { minHeight: 44, alignItems: "center" } }}>
                <FiMapPin size={15} color={DARK_MUTED} style={{ marginTop: 2, flexShrink: 0 }} />
                <Typography variant="body2" sx={{ color: DARK_MUTED, fontSize: "0.8125rem" }}>
                  Bangalore, Karnataka, India
                </Typography>
              </Stack>
            </Stack>

            {/* Social */}
            <Typography variant="overline" sx={{ color: DARK_MUTED, fontSize: "0.65rem", letterSpacing: "0.1em", display: "block", mb: 1, [MQ_MOBILE]: { fontSize: "0.6875rem" } }}>
              Follow Us
            </Typography>
            <Stack direction="row" sx={{ gap: 0.75 }}>
              {SOCIAL_LINKS.map(({ icon: Icon, label, url }) => (
                <IconButton
                  key={label}
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} (opens in a new tab)`}
                  size="small"
                  sx={{
                    color: DARK_MUTED,
                    border: `1px solid ${DARK_BORDER}`,
                    borderRadius: 1.5,
                    p: 0.875,
                    [MQ_MOBILE]: { minWidth: 44, minHeight: 44 },
                    "&:hover": { bgcolor: "rgba(155, 44, 61,0.16)", color: "#c65d6e", borderColor: "#c65d6e" },
                    transition: "all 150ms ease",
                  }}
                >
                  <Icon size={16} />
                </IconButton>
              ))}
            </Stack>
          </Grid>

          {/* Quick Links column */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <Typography variant="overline" sx={{ color: "#fff", fontSize: "0.7rem", letterSpacing: "0.1em", fontWeight: 700, display: "block", mb: 2 }}>
              Quick Links
            </Typography>
            <Stack component="nav" aria-label="Footer quick links" sx={{ gap: 0.75, [MQ_MOBILE]: { gap: 0 } }}>
              {QUICK_LINKS.map(({ label, to, icon: Icon }) => (
                <MuiLink
                  key={to}
                  component={Link}
                  to={to}
                  sx={{
                    display: "flex", alignItems: "center", gap: 1,
                    color: DARK_MUTED, textDecoration: "none", fontSize: "0.8125rem",
                    py: 0.375,
                    [MQ_MOBILE]: { minHeight: 44, fontSize: "0.875rem" },
                    "&:hover": { color: "#c65d6e", pl: 0.5 },
                    transition: "all 150ms ease",
                  }}
                >
                  <Icon size={14} style={{ flexShrink: 0 }} />
                  {label}
                </MuiLink>
              ))}
            </Stack>
          </Grid>

          {/* Business Hours column */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <Typography variant="overline" sx={{ color: "#fff", fontSize: "0.7rem", letterSpacing: "0.1em", fontWeight: 700, display: "block", mb: 2 }}>
              Business Hours
            </Typography>
            <Stack sx={{ gap: 1.25 }}>
              {BUSINESS_HOURS.map(({ day, time, isOpen }) => (
                <Box key={day}>
                  <Typography variant="caption" sx={{ color: DARK_MUTED, display: "block", mb: 0.25, fontSize: "0.75rem" }}>
                    {day}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                      color: isOpen ? "#0f9488" : "#ef4444" /* teal on dark footer bg: keep the lighter shade for contrast */,
                    }}
                  >
                    {time}
                  </Typography>
                </Box>
              ))}
              <Typography variant="caption" sx={{ color: "#7d8491", fontSize: "0.7rem", mt: 0.5 }}>
                All times in IST (GMT+5:30)
              </Typography>
            </Stack>
          </Grid>

          {/* Newsletter column */}
          <Grid size={{ xs: 12, md: 3.5 }}>
            <Typography variant="overline" sx={{ color: "#fff", fontSize: "0.7rem", letterSpacing: "0.1em", fontWeight: 700, display: "block", mb: 2 }}>
              Newsletter
            </Typography>
            <Typography variant="body2" sx={{ color: DARK_MUTED, mb: 2, fontSize: "0.8125rem", lineHeight: 1.6 }}>
              Subscribe to get special offers &amp; updates!
            </Typography>
            <Box component="form" onSubmit={newsletter.submit} noValidate>
              <TextField
                type="email"
                placeholder="Enter your email"
                aria-label="Email for newsletter"
                size="small"
                fullWidth
                variant="outlined"
                autoComplete="email"
                value={newsletter.email}
                onChange={newsletter.onChange}
                disabled={newsletter.loading}
                error={newsletter.status === "error"}
                sx={{
                  mb: 1.25,
                  [MQ_MOBILE]: { "& .MuiOutlinedInput-root": { minHeight: 48 } },
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "rgba(255,255,255,0.06)",
                    borderRadius: 2,
                    color: DARK_TEXT,
                    "& fieldset": { borderColor: DARK_BORDER },
                    "&:hover fieldset": { borderColor: "rgba(255,255,255,0.2)" },
                    "&.Mui-focused fieldset": { borderColor: "#c65d6e" },
                  },
                  "& input::placeholder": { color: DARK_MUTED, opacity: 1 },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                fullWidth
                aria-label="Subscribe"
                disabled={newsletter.loading}
                sx={{
                  bgcolor: "#6d1a27",
                  color: "#fff",
                  borderRadius: 2,
                  fontWeight: 600,
                  textTransform: "none",
                  "&:hover": { bgcolor: "#5e1420" },
                  mb: 1,
                  [MQ_MOBILE]: { minHeight: 48, fontSize: "0.9375rem", fontWeight: 600 },
                }}
              >
                {newsletter.loading ? "Subscribing…" : "Subscribe"}
              </Button>
              <Typography
                variant="caption"
                role="status"
                aria-live="polite"
                sx={{
                  display: "block",
                  fontSize: "0.75rem",
                  lineHeight: 1.5,
                  color:
                    newsletter.status === "success" ? "#2dd4bf"
                    : newsletter.status === "error" ? "#f87171"
                    : "#7d8491",
                }}
              >
                {newsletter.message || "No spam, ever. Unsubscribe anytime."}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* ── Bottom Bar ────────────────────────────────────────────── */}
      <Box sx={{ bgcolor: "#0a0c0f", borderTop: `1px solid ${DARK_BORDER}` }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          sx={{ alignItems: "center", justifyContent: "space-between", gap: 1.5, maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 4, md: 6 }, py: 2.5,
            // Chat FAB (bottom 76 + 56 tall) must clear the legal links at page end
            [MQ_MOBILE]: { pb: "calc(var(--m-fab-clearance, 148px) + env(safe-area-inset-bottom))" } }}
        >
          <Typography variant="caption" sx={{ color: "#7d8491", fontSize: "0.8rem" }}>
            © {new Date().getFullYear()}{" "}
            <Box component="strong" sx={{ color: DARK_MUTED }}>
              Infinity Craft Space
            </Box>
            . All rights reserved.
          </Typography>

          <Stack
            component="nav"
            direction="row"
            aria-label="Footer legal links"
            divider={<Box sx={{ width: 1, height: 12, bgcolor: "#334155", borderRadius: 1 }} />}
            sx={{ gap: 1.5, alignItems: "center" }}
          >
            {[
              { label: "Terms",   to: "/terms-and-conditions", component: Link },
              { label: "Returns", to: "/return-policy",        component: Link },
              { label: "Support", to: "/contact-us",           component: Link },
              { label: "Privacy", to: "/privacy-policy", component: Link },
            ].map(({ label, to, href, component }) => (
              <MuiLink
                key={label}
                component={component || "a"}
                {...(to ? { to } : { href })}
                sx={{
                  color: "#7d8491",
                  textDecoration: "none",
                  fontSize: "0.75rem",
                  [MQ_MOBILE]: { minHeight: 44, display: "inline-flex", alignItems: "center", fontSize: "0.8125rem" },
                  "&:hover": { color: "#9b2c3d" },
                  transition: "color 150ms ease",
                }}
              >
                {label}
              </MuiLink>
            ))}
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}
