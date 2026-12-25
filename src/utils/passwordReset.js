/**
 * Email-OTP password reset: pure validation/formatting helpers for the
 * forgot-password flow (POST /api/auth/forgot-password, then
 * POST /api/auth/reset-password {email, otp, newPassword}).
 * Password rules mirror the Register page checklist.
 */

export const OTP_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 30;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidResetEmail = (email) =>
  typeof email === "string" && EMAIL_REGEX.test(email.trim());

/** Keep only digits, capped at the OTP length (paste/autofill friendly). */
export const normalizeOtp = (value) =>
  String(value ?? "").replace(/\D/g, "").slice(0, OTP_LENGTH);

export const isValidOtp = (otp) => new RegExp(`^\\d{${OTP_LENGTH}}$`).test(String(otp ?? ""));

export const PASSWORD_RULES = [
  { key: "length", label: "8+ characters", test: (p) => p.length >= 8 },
  { key: "upper", label: "Uppercase", test: (p) => /[A-Z]/.test(p) },
  { key: "lower", label: "Lowercase", test: (p) => /[a-z]/.test(p) },
  { key: "number", label: "Number", test: (p) => /\d/.test(p) },
  { key: "special", label: "Special char", test: (p) => /[@$!%*?&]/.test(p) },
];

export const passwordMeetsRules = (password) =>
  typeof password === "string" && PASSWORD_RULES.every((r) => r.test(password));

/**
 * Validate step 2 of the flow. Returns an errors object keyed by field;
 * empty means the reset can be submitted.
 */
export function validateOtpReset({ email, otp, newPassword, confirmPassword } = {}) {
  const errors = {};
  if (!isValidResetEmail(email || "")) errors.email = "Please enter a valid email address.";
  if (!isValidOtp(normalizeOtp(otp))) errors.otp = `Enter the ${OTP_LENGTH}-digit code from your email.`;
  if (!passwordMeetsRules(newPassword || "")) {
    errors.newPassword = "Password must meet all the requirements below.";
  }
  if (!confirmPassword) errors.confirmPassword = "Please re-enter your new password.";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

/**
 * Friendly message for a failed forgot/reset request. The server message
 * wins when it is specific (wrong/expired code); rate limits and generic
 * failures get plain guidance. Never reveals whether an account exists.
 */
export function resetErrorMessage(status, serverMessage) {
  if (status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  const msg = typeof serverMessage === "string" ? serverMessage.trim() : "";
  if (msg && !/^(error|failed|something went wrong)/i.test(msg)) return msg;
  return "Something went wrong. Please check the code and try again.";
}
