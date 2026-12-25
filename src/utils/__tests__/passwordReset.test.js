import { describe, it, expect } from "vitest";
import {
  normalizeOtp,
  isValidOtp,
  isValidResetEmail,
  passwordMeetsRules,
  validateOtpReset,
  resetErrorMessage,
} from "../passwordReset";

describe("OTP helpers", () => {
  it("normalises pasted/autofilled codes to 6 digits", () => {
    expect(normalizeOtp(" 12-34 56 ")).toBe("123456");
    expect(normalizeOtp("12345678")).toBe("123456");
    expect(normalizeOtp("abcdef")).toBe("");
    expect(isValidOtp("123456")).toBe(true);
    expect(isValidOtp("12345")).toBe(false);
  });

  it("validates the reset email", () => {
    expect(isValidResetEmail("a@b.com")).toBe(true);
    expect(isValidResetEmail("not-an-email")).toBe(false);
    expect(isValidResetEmail("")).toBe(false);
  });
});

describe("validateOtpReset", () => {
  const good = { email: "a@b.com", otp: "123456", newPassword: "Secret1!", confirmPassword: "Secret1!" };

  it("accepts a complete, valid reset", () => {
    expect(validateOtpReset(good)).toEqual({});
  });

  it("flags bad code, weak password and mismatch per field", () => {
    const errors = validateOtpReset({ ...good, otp: "123", newPassword: "weak", confirmPassword: "different" });
    expect(errors.otp).toBeTruthy();
    expect(errors.newPassword).toBeTruthy();
    expect(errors.confirmPassword).toBeTruthy();
  });

  it("password rules match the register checklist", () => {
    expect(passwordMeetsRules("Secret1!")).toBe(true);
    expect(passwordMeetsRules("secret1!")).toBe(false); // no uppercase
    expect(passwordMeetsRules("Secret!!")).toBe(false); // no number
    expect(passwordMeetsRules("Secret12")).toBe(false); // no special
    expect(passwordMeetsRules("Se1!")).toBe(false); // too short
  });
});

describe("resetErrorMessage", () => {
  it("explains rate limits plainly", () => {
    expect(resetErrorMessage(429, "whatever")).toContain("Too many attempts");
  });
  it("passes through specific server messages (wrong/expired code)", () => {
    expect(resetErrorMessage(400, "Invalid or expired code")).toBe("Invalid or expired code");
  });
  it("falls back to generic guidance", () => {
    expect(resetErrorMessage(500, "")).toContain("try again");
    expect(resetErrorMessage(undefined, undefined)).toContain("try again");
  });
});
