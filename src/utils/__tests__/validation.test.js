import { describe, it, expect } from "vitest";
import { validateLogin, validateRegister, isValid } from "../validation";
import { formatPrice, formatOrderId } from "../formatters";

describe("validation", () => {
  it("accepts a valid login", () => {
    expect(isValid(validateLogin({ email: "a@b.com", password: "secret" }))).toBe(true);
  });
  it("rejects bad email and missing password", () => {
    const errors = validateLogin({ email: "nope", password: "" });
    expect(errors.email).toBeTruthy();
    expect(errors.password).toBeTruthy();
  });
  it("enforces registration password rules", () => {
    expect(validateRegister({ username: "gowtham", email: "a@b.com", password: "short" }).password).toBeTruthy();
    expect(validateRegister({ username: "gowtham", email: "a@b.com", password: "longenough" }).password).toBeTruthy();
    expect(isValid(validateRegister({ username: "gowtham", email: "a@b.com", password: "longenough!" }))).toBe(true);
  });
});

describe("formatters", () => {
  it("formats prices and order ids", () => {
    expect(formatPrice(1234.5)).toBe("₹1234.50");
    expect(formatPrice(null)).toBe("₹0.00");
    expect(formatOrderId("507f1f77bcf86cd799439011")).toBe("#99439011");
    expect(formatOrderId(null)).toBe("—");
  });
});
