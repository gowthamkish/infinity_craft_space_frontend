import { useState, useContext, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ToastContext } from "../context/ToastContext";
import SEOHead, { SEO_CONFIG } from "../components/SEOHead";
import api from "../api/axios";
import {
  Box,
  Button,
  TextField,
  Alert,
  Typography,
  Link,
  IconButton,
  InputAdornment,
  CircularProgress,
} from "@mui/material";
import { FiCheck, FiEye, FiEyeOff } from "react-icons/fi";
import {
  OTP_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  PASSWORD_RULES,
  isValidResetEmail,
  normalizeOtp,
  validateOtpReset,
  resetErrorMessage,
} from "../utils/passwordReset";

// ── Brand panel ──────────────────────────────────────────────────────────────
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
            fontWeight: 800, mb: 0.75,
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

// ── Step bar ─────────────────────────────────────────────────────────────────
const STEPS = ["Email", "Code & new password"];

function StepBar({ current }) {
  return (
    <Box
      aria-label="Progress"
      sx={{ display: "flex", alignItems: "center", justifyContent: { xs: "center", sm: "flex-start" }, mb: 3 }}
    >
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <Box key={label} sx={{ display: "flex", alignItems: "center" }}>
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5 }}>
              <Box
                sx={{
                  width: 32, height: 32, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: "0.85rem",
                  background: done
                    ? "linear-gradient(135deg,#10b981,#059669)"
                    : active
                    ? "linear-gradient(135deg,#7b1e2b,#6d1a27)"
                    : "#e5e7eb",
                  color: done || active ? "white" : "#9ca3af",
                  transition: "all 0.25s",
                }}
              >
                {done ? <FiCheck size={14} /> : i + 1}
              </Box>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  color: done ? "#059669" : active ? "#6d1a27" : "#9ca3af",
                  fontSize: { xs: "0.75rem", sm: "0.72rem" }, whiteSpace: "nowrap",
                }}
              >
                {label}
              </Typography>
            </Box>
            {i < STEPS.length - 1 && (
              <Box
                sx={{
                  width: { xs: 24, sm: 40 }, height: 2, mx: 0.5, mb: 2.5, flexShrink: 0,
                  bgcolor: done ? "#10b981" : "#e5e7eb",
                  borderRadius: 1,
                  transition: "background-color 0.25s",
                }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
}


// ── ForgotPassword page (email OTP) ──────────────────────────────────────────
// Step 1: email → POST /api/auth/forgot-password (generic response either
// way, so it never reveals whether an account exists).
// Step 2: 6-digit code from that email + new password →
// POST /api/auth/reset-password {email, otp, newPassword} → sign in.
const MOBILE_INPUT_SX = {
  "@media (max-width: 768px)": {
    "& .MuiInputBase-input": { fontSize: 16 },
    "& .MuiIconButton-root": { minWidth: 40, minHeight: 40 },
    "& .MuiFormHelperText-root": { fontSize: "0.8125rem" },
  },
};

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { addSuccess, addError } = useContext(ToastContext);
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState("");
  const emailRef = useRef(null);
  const otpRef = useRef(null);

  // Focus without scrolling, and only where there's a real keyboard — on
  // touch it would raise the on-screen keyboard before the user has read
  // anything. (On step 2 the tap that got them there counts as intent,
  // but the code may arrive via autofill, so the same rule is fine.)
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) {
      (step === 1 ? emailRef : otpRef).current?.focus({ preventScroll: true });
    }
  }, [step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const requestCode = async () => {
    const { data } = await api.post("/api/auth/forgot-password", {
      email: email.trim().toLowerCase(),
    });
    return data;
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!isValidResetEmail(email)) {
      setFieldErrors({ email: "Please enter a valid email address." });
      return;
    }
    setError("");
    setFieldErrors({});
    setLoading(true);
    try {
      const data = await requestCode();
      setNotice(
        data?.message ||
          "If an account exists for that email, we've sent a 6-digit code to it. It expires soon — check your inbox and spam folder.",
      );
      setStep(2);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      const msg = resetErrorMessage(err.response?.status, err.response?.data?.error || err.response?.data?.message);
      setError(msg);
      addError(msg, "Request Failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setError("");
    setResending(true);
    try {
      await requestCode();
      setNotice(`We've sent a new code to ${email.trim().toLowerCase()}. Use the latest one — older codes stop working.`);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(resetErrorMessage(err.response?.status, err.response?.data?.error || err.response?.data?.message));
    } finally {
      setResending(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    const errors = validateOtpReset({ email, otp, newPassword, confirmPassword });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setError("");
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", {
        email: email.trim().toLowerCase(),
        otp: normalizeOtp(otp),
        newPassword,
      });
      addSuccess(
        "Your password has been reset. Please sign in with your new password.",
        "Password Reset Successful",
        { duration: 6000 },
      );
      navigate("/login");
    } catch (err) {
      // Wrong/expired code and rate limits land here with a clear message;
      // the form stays filled so they can fix the code and retry.
      setError(resetErrorMessage(err.response?.status, err.response?.data?.error || err.response?.data?.message));
    } finally {
      setLoading(false);
    }
  };

  const passwordField = (label, value, setValue, field, autoComplete) => (
    <TextField
      label={label}
      type={showPassword ? "text" : "password"}
      fullWidth
      required
      autoComplete={autoComplete}
      value={value}
      onChange={(e) => { setValue(e.target.value); setFieldErrors((p) => ({ ...p, [field]: "" })); setError(""); }}
      error={!!fieldErrors[field]}
      helperText={fieldErrors[field] || ""}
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
      sx={{ mb: 1.5 }}
    />
  );

  return (
    <>
      <SEOHead
        title={`Forgot Password · ${SEO_CONFIG.SITE_NAME}`}
        description="Reset your InfinityCraftSpace account password."
        noindex={true}
      />

      <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
        <BrandPanel
          title="Infinity Craft Space"
          subtitle="Premium craft supplies for creative minds"
          perks={[
            { icon: "🔒", text: "Secure account recovery" },
            { icon: "✉️", text: "A code sent to your email" },
            { icon: "⏱️", text: "Done in 2 simple steps" },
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
            <StepBar current={step - 1} />

            <Typography variant="h5" className="mt-auth-title" sx={{ fontWeight: 800, mb: 0.5, fontSize: { xs: "1.625rem", sm: "1.5rem" }, lineHeight: 1.25, overflowWrap: "anywhere" }}>
              {step === 1 ? "Forgot Password?" : "Enter your code"}
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", mb: 2.5 }}>
              {step === 1
                ? "Enter your registered email and we'll send you a 6-digit code to reset your password."
                : `We sent a 6-digit code to ${email.trim().toLowerCase()}. Enter it below with your new password.`}
            </Typography>

            {notice && step === 2 && (
              <Alert severity="info" sx={{ mb: 2.5, borderRadius: 2, fontSize: "0.85rem" }}>
                {notice}
              </Alert>
            )}
            {error && (
              <Alert severity="error" sx={{ mb: 2 }} role="alert">
                {error}
              </Alert>
            )}

            {step === 1 ? (
              <Box component="form" onSubmit={handleEmailSubmit} noValidate sx={MOBILE_INPUT_SX}>
                <TextField
                  id="reset-email"
                  label="Email address"
                  type="email"
                  fullWidth
                  required
                  inputRef={emailRef}
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setFieldErrors({}); setError(""); }}
                  error={!!fieldErrors.email}
                  helperText={fieldErrors.email || ""}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ mb: 2.5 }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  fullWidth
                  disabled={loading || !email.trim()}
                  sx={{ height: 52, fontWeight: 700, fontSize: "0.9375rem", borderRadius: "12px" }}
                >
                  {loading ? (
                    <><CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />Sending code…</>
                  ) : (
                    "Send reset code →"
                  )}
                </Button>
              </Box>
            ) : (
              <Box component="form" onSubmit={handleResetSubmit} noValidate sx={MOBILE_INPUT_SX}>
                <TextField
                  id="reset-otp"
                  label={`${OTP_LENGTH}-digit code`}
                  type="text"
                  fullWidth
                  required
                  inputRef={otpRef}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => { setOtp(normalizeOtp(e.target.value)); setFieldErrors((p) => ({ ...p, otp: "" })); setError(""); }}
                  error={!!fieldErrors.otp}
                  helperText={fieldErrors.otp || "Check your inbox and spam folder."}
                  slotProps={{
                    inputLabel: { shrink: true },
                    htmlInput: { maxLength: OTP_LENGTH, pattern: "[0-9]*", style: { letterSpacing: "0.35em", fontWeight: 700 } },
                  }}
                  sx={{ mb: 2 }}
                />

                {passwordField("New password", newPassword, setNewPassword, "newPassword", "new-password")}

                {/* Requirements checklist — same rules as Register */}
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
                  {PASSWORD_RULES.map((rule) => {
                    const met = rule.test(newPassword);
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

                {passwordField("Confirm new password", confirmPassword, setConfirmPassword, "confirmPassword", "new-password")}

                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  fullWidth
                  disabled={loading || otp.length !== OTP_LENGTH || !newPassword || !confirmPassword}
                  sx={{ height: 52, fontWeight: 700, fontSize: "0.9375rem", borderRadius: "12px" }}
                >
                  {loading ? (
                    <><CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />Resetting…</>
                  ) : (
                    "Reset password"
                  )}
                </Button>

                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1.5, flexWrap: "wrap", gap: 1 }}>
                  <Link
                    component="button"
                    type="button"
                    variant="body2"
                    onClick={() => { setStep(1); setOtp(""); setError(""); setFieldErrors({}); }}
                    sx={{ cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", minHeight: 40, px: 1 }}
                  >
                    ← Use a different email
                  </Link>
                  <Button
                    type="button"
                    variant="text"
                    size="small"
                    onClick={handleResend}
                    disabled={cooldown > 0 || resending}
                    sx={{ textTransform: "none", fontWeight: 600, minHeight: 40 }}
                  >
                    {resending ? "Sending…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
                  </Button>
                </Box>
              </Box>
            )}

            <Box sx={{ textAlign: "center", mt: 2.5 }}>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => navigate("/login")}
                sx={{ cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", minHeight: 40, px: 1 }}
              >
                ← Back to Sign In
              </Link>
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
}
