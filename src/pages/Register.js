import { useDispatch } from "react-redux";
import { register, googleLogin } from "../features/authSlice";
import GoogleSignInButton from "../components/GoogleSignInButton";
import usePostLogin from "../hooks/usePostLogin";
import { validateRegister } from "../utils/validation";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import {
  Box,
  Button,
  TextField,
  Alert,
  Typography,
  Divider,
  Link,
  IconButton,
  InputAdornment,
  CircularProgress,
} from "@mui/material";
import { FiEye, FiEyeOff, FiCheck } from "react-icons/fi";

// ── Brand panel (same as Login) ──────────────────────────────────────────────
function BrandPanel({ title, subtitle, perks }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        display: { xs: "none", lg: "flex" },
        flex: "0 0 420px",
        background: "linear-gradient(135deg, #151a21 0%, #1b2029 45%, #6d1a27 100%)",
        alignItems: "center",
        justifyContent: "center",
        p: "3rem 2.5rem",
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 30% 80%, rgba(15, 148, 136,0.20) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(244,167,185,0.18) 0%, transparent 50%)",
        },
      }}
    >
      <Box sx={{ position: "relative", zIndex: 1, color: "white" }}>
        <Box
          component="img"
          src="/ICS_Logo_160.jpeg"
          alt="Infinity Craft Space"
          sx={{ width: 80, height: 80, borderRadius: "20px", objectFit: "cover", mb: 2.5, boxShadow: "0 8px 32px rgba(0,0,0,0.35)" }}
        />
        <Typography
          variant="h5"
          sx={{
            fontWeight: 800,
            mb: 0.75,
            background: "linear-gradient(135deg, #fff 0%, #d98e96 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          {title}
        </Typography>
        <Typography sx={{ color: "rgba(255,255,255,0.70)", mb: 3, fontSize: "0.9375rem", lineHeight: 1.5 }}>
          {subtitle}
        </Typography>
        <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, display: "flex", flexDirection: "column", gap: 1.5 }}>
          {perks.map(({ icon, text }) => (
            <Box component="li" key={text} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box
                sx={{
                  width: 36, height: 36, borderRadius: "10px",
                  background: "rgba(255,255,255,0.10)", backdropFilter: "blur(4px)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1rem", flexShrink: 0,
                }}
              >
                {icon}
              </Box>
              <Typography sx={{ color: "rgba(255,255,255,0.85)", fontSize: "0.9375rem" }}>
                {text}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

// ── Password strength helpers ────────────────────────────────────────────────
const PW_RULES = [
  { key: "length",  label: "8+ characters",  test: (p) => p.length >= 8 },
  { key: "upper",   label: "Uppercase",       test: (p) => /[A-Z]/.test(p) },
  { key: "lower",   label: "Lowercase",       test: (p) => /[a-z]/.test(p) },
  { key: "number",  label: "Number",          test: (p) => /\d/.test(p) },
  { key: "special", label: "Special char",    test: (p) => /[@$!%*?&]/.test(p) },
];

function getStrength(password) {
  if (!password) return null;
  const met = PW_RULES.filter((r) => r.test(password)).length;
  if (met <= 1) return { level: "weak",   label: "Weak",   color: "#ef4444", pct: "20%" };
  if (met === 2) return { level: "fair",   label: "Fair",   color: "#c9a227", pct: "40%" };
  if (met === 3) return { level: "good",   label: "Good",   color: "#3b82f6", pct: "70%" };
  return           { level: "strong", label: "Strong", color: "#10b981", pct: "100%" };
}

// ── Register page ────────────────────────────────────────────────────────────
export default function Register() {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [touched, setTouched] = useState({});

  // No security questions: password recovery uses an emailed code
  // (/forgot-password), so registration is a single step.
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const finishLogin = usePostLogin();

  const strength = getStrength(form.password);
  const missing = [!form.username && "a username", !form.email && "your email", !form.password && "a password"].filter(Boolean);

  const clearFieldError = (field) =>
    setValidationErrors((prev) => ({ ...prev, [field]: "" }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ username: true, email: true, password: true });
    setError("");
    const errors = validateRegister(form);
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await dispatch(register({ ...form })).unwrap();
      localStorage.setItem(
        "registrationSuccess",
        "Account created! Please sign in with your new credentials.",
      );
      navigate("/login");
    } catch (err) {
      setLoading(false);
      if (typeof err === "string") {
        setError(err);
      } else if (err?.errors && Array.isArray(err.errors)) {
        const fieldErrors = {};
        err.errors.forEach((e) => { fieldErrors[e.field] = e.message; });
        setValidationErrors(fieldErrors);
        setError("Please fix the errors below.");
      } else {
        setError(err?.error || "Registration failed. Please try again.");
      }
    }
  };

  const handleGoogleCredential = async (idToken) => {
    setError("");
    try {
      const data = await dispatch(googleLogin(idToken)).unwrap();
      await finishLogin(data);
    } catch (err) {
      setError(typeof err === "string" ? err : "Google sign-in failed. Please try again.");
    }
  };

  return (
    <>
      <SEOHead
        title={`Create account · ${SEO_CONFIG.SITE_NAME}`}
        description="Join Infinity Craft Space to access premium craft supplies and more."
        noindex={true}
        canonical={`${SEO_CONFIG.SITE_URL}/register`}
      />

      <Box sx={{ display: "flex", minHeight: "100vh", "@supports (height: 100dvh)": { minHeight: "100dvh" }, bgcolor: "background.default" }}>
        <BrandPanel
          title="Join our creative community"
          subtitle="Get access to premium craft products and exclusive member perks."
          perks={[
            { icon: "🎁", text: "Exclusive member offers" },
            { icon: "📦", text: "Order tracking & history" },
            { icon: "❤️", text: "Save to wishlist" },
            { icon: "⭐", text: "Leave product reviews" },
          ]}
        />

        {/* Right: form panel */}
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: { xs: "1.5rem 1rem", sm: "2rem" }, minWidth: 0,
            overflowY: "auto",
          }}
        >
          <Box sx={{ width: "100%", maxWidth: 420 }}>
            <Typography variant="h5" className="mt-auth-title" sx={{ fontWeight: 800, mb: 0.5, fontSize: { xs: "1.625rem", sm: "1.5rem" }, lineHeight: 1.25, overflowWrap: "anywhere" }}>
              Create your account
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", mb: 2.5 }}>
              Join Infinity Craft Space — it's free
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box sx={{ mb: 2 }}>
              <GoogleSignInButton
                onCredential={handleGoogleCredential}
                onError={setError}
                disabled={loading}
              />
            </Box>
            <Divider sx={{ mb: 2 }}>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                or create account with email
              </Typography>
            </Divider>

            <Box component="form" onSubmit={handleSubmit} noValidate sx={{ "@media (max-width: 768px)": { "& .MuiInputBase-input": { fontSize: 16 }, "& .MuiIconButton-root": { minWidth: 40, minHeight: 40 }, "& .MuiFormHelperText-root": { fontSize: "0.8125rem" } } }}>
                <TextField
                  label="Username"
                  type="text"
                  fullWidth
                  required
                  autoComplete="username"
                  placeholder="Choose a username"
                  value={form.username}
                  onChange={(e) => { setForm({ ...form, username: e.target.value }); clearFieldError("username"); }}
                  onBlur={() => setTouched((p) => ({ ...p, username: true }))}
                  error={!!(touched.username && validationErrors.username)}
                  helperText={touched.username && validationErrors.username ? validationErrors.username : "3+ characters — letters, numbers or underscores."}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ mb: 2 }}
                />

                <TextField
                  label="Email address"
                  type="email"
                  fullWidth
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => { setForm({ ...form, email: e.target.value }); clearFieldError("email"); }}
                  onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                  error={!!(touched.email && validationErrors.email)}
                  helperText={touched.email && validationErrors.email ? validationErrors.email : ""}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ mb: 2 }}
                />

                <TextField
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  fullWidth
                  required
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={(e) => { setForm({ ...form, password: e.target.value }); clearFieldError("password"); }}
                  onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                  error={!!(touched.password && validationErrors.password)}
                  helperText={touched.password && validationErrors.password ? validationErrors.password : ""}
                  slotProps={{
                    inputLabel: { shrink: true },
                    input: {
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            edge="end"
                            tabIndex={-1}
                            size="small"
                          >
                            {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={{ mb: 1 }}
                />

                {/* Password strength */}
                {form.password && strength && (
                  <Box sx={{ mb: 1.5 }}>
                    <Box sx={{ height: 4, borderRadius: 1, bgcolor: "#e5e7eb", overflow: "hidden", mb: 0.5 }}>
                      <Box
                        sx={{
                          height: "100%",
                          width: strength.pct,
                          bgcolor: strength.color,
                          borderRadius: 1,
                          transition: "width 300ms ease, background-color 300ms ease",
                        }}
                      />
                    </Box>
                    <Typography variant="caption" sx={{ color: strength.color, fontWeight: 500 }}>
                      Password strength: {strength.label}
                    </Typography>
                  </Box>
                )}

                {/* Requirements checklist — visible up front, matches backend rules */}
                {(
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "0.3rem 0.5rem",
                      mb: 2,
                      p: 1.25,
                      bgcolor: "grey.50",
                      borderRadius: 2,
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    {PW_RULES.map((rule) => {
                      const met = rule.test(form.password);
                      return (
                        <Box key={rule.key} sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <Box
                            sx={{
                              width: 14, height: 14, borderRadius: "50%",
                              border: "1.5px solid",
                              borderColor: met ? "#10b981" : "grey.400",
                              bgcolor: met ? "#10b981" : "transparent",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              flexShrink: 0,
                              transition: "all 200ms ease",
                            }}
                          >
                            {met && <FiCheck size={8} color="white" />}
                          </Box>
                          <Typography variant="caption" sx={{ color: met ? "#10b981" : "text.secondary" }}>
                            {rule.label}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Box>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  color="secondary"
                  fullWidth
                  disabled={loading || !form.username || !form.email || !form.password}
                  sx={{ height: 52, fontWeight: 700, fontSize: "0.9375rem", mb: 1.5, borderRadius: "12px" }}
                >
                  {loading ? (
                    <><CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />Creating account…</>
                  ) : (
                    "Create account"
                  )}
                </Button>
                {missing.length > 0 && (
                  <Typography variant="caption" sx={{ display: "block", textAlign: "center", color: "text.secondary", mb: 1 }}>
                    Add {missing.join(", ")} to create your account.
                  </Typography>
                )}

                <Divider sx={{ my: 1.5 }}>
                  <Typography variant="caption" sx={{ color: "text.secondary" }}>or</Typography>
                </Divider>

                <Button
                  type="button"
                  variant="outlined"
                  color="primary"
                  fullWidth
                  onClick={() => navigate("/login")}
                  sx={{ height: 52, fontWeight: 600, fontSize: "0.9375rem", borderRadius: "12px" }}
                >
                  Sign in to existing account
                </Button>

                <Box sx={{ textAlign: "center", mt: 2.5 }}>
                  <Link
                    component="button"
                    type="button"
                    variant="body2"
                    onClick={() => navigate("/products")}
                    sx={{ cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", minHeight: 40, px: 1 }}
                  >
                    Continue browsing without an account →
                  </Link>
                </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
}
