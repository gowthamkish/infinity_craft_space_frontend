/**
 * Guest checkout contact details: validation + payload shaping.
 * Pure functions, unit-tested in __tests__/guestCheckout.test.js.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile numbers start with 6–9.
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const isValidGuestEmail = (email) =>
  typeof email === "string" && EMAIL_REGEX.test(email.trim());

/**
 * Normalize an Indian mobile number to its bare 10 digits.
 * Tolerates +91 / 91 / leading 0 prefixes and spaces, dashes, parentheses.
 * Returns null when the result is not a valid 10-digit Indian mobile.
 */
export function normalizeGuestPhone(phone) {
  if (phone == null) return null;
  let digits = String(phone).replace(/[^\d]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return INDIAN_MOBILE_REGEX.test(digits) ? digits : null;
}

export const isValidGuestPhone = (phone) => normalizeGuestPhone(phone) !== null;

/**
 * Validate guest contact details. Returns an errors object keyed by field;
 * empty object means valid.
 */
export function validateGuestDetails({ name, email, phone } = {}) {
  const errors = {};
  if (!name || !String(name).trim()) {
    errors.name = "Please enter your name";
  } else if (String(name).trim().length < 2) {
    errors.name = "Please enter your full name";
  }
  if (!email || !String(email).trim()) {
    errors.email = "Please enter your email address";
  } else if (!isValidGuestEmail(email)) {
    errors.email = "Please enter a valid email address";
  }
  if (!phone || !String(phone).trim()) {
    errors.phone = "Please enter your phone number";
  } else if (!isValidGuestPhone(phone)) {
    errors.phone = "Please enter a valid 10-digit Indian mobile number";
  }
  return errors;
}

/**
 * The exact `guest` object sent to the payment create/verify endpoints:
 * { name, email, phone } with phone normalized to 10 digits.
 * Returns null when the details are incomplete/invalid.
 */
export function buildGuestPayload({ name, email, phone } = {}) {
  if (Object.keys(validateGuestDetails({ name, email, phone })).length > 0) {
    return null;
  }
  return {
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    phone: normalizeGuestPhone(phone),
  };
}
