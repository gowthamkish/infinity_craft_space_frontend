import { describe, it, expect } from "vitest";
import {
  normalizeGuestPhone,
  isValidGuestEmail,
  validateGuestDetails,
  buildGuestPayload,
} from "../guestCheckout";

describe("normalizeGuestPhone", () => {
  it("accepts bare 10-digit Indian mobiles", () => {
    expect(normalizeGuestPhone("9876543210")).toBe("9876543210");
    expect(normalizeGuestPhone("6123456789")).toBe("6123456789");
  });

  it("tolerates +91 / 91 / 0 prefixes and separators", () => {
    expect(normalizeGuestPhone("+91 98765 43210")).toBe("9876543210");
    expect(normalizeGuestPhone("+919876543210")).toBe("9876543210");
    expect(normalizeGuestPhone("91-98765-43210")).toBe("9876543210");
    expect(normalizeGuestPhone("098765 43210")).toBe("9876543210");
    expect(normalizeGuestPhone("(98765) 43210")).toBe("9876543210");
  });

  it("rejects invalid numbers", () => {
    expect(normalizeGuestPhone("1234567890")).toBeNull(); // starts with 1
    expect(normalizeGuestPhone("5876543210")).toBeNull(); // starts with 5
    expect(normalizeGuestPhone("987654321")).toBeNull(); // 9 digits
    expect(normalizeGuestPhone("98765432109")).toBeNull(); // 11, no 0 prefix
    expect(normalizeGuestPhone("+1 415 555 0132")).toBeNull();
    expect(normalizeGuestPhone("")).toBeNull();
    expect(normalizeGuestPhone(null)).toBeNull();
    expect(normalizeGuestPhone(undefined)).toBeNull();
  });
});

describe("guest email + details validation", () => {
  it("validates email format", () => {
    expect(isValidGuestEmail("a@b.co")).toBe(true);
    expect(isValidGuestEmail(" first.last+tag@example.com ")).toBe(true);
    expect(isValidGuestEmail("not-an-email")).toBe(false);
    expect(isValidGuestEmail("a@b")).toBe(false);
    expect(isValidGuestEmail("a b@c.com")).toBe(false);
    expect(isValidGuestEmail("")).toBe(false);
  });

  it("returns per-field errors and passes valid details", () => {
    expect(
      validateGuestDetails({ name: "Priya Sharma", email: "priya@example.com", phone: "+91 98765 43210" }),
    ).toEqual({});
    const errors = validateGuestDetails({ name: "", email: "nope", phone: "123" });
    expect(errors.name).toBeTruthy();
    expect(errors.email).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(validateGuestDetails()).toMatchObject({
      name: expect.any(String),
      email: expect.any(String),
      phone: expect.any(String),
    });
  });
});

describe("buildGuestPayload", () => {
  it("shapes the exact {name, email, phone} payload, normalized", () => {
    expect(
      buildGuestPayload({ name: "  Priya Sharma ", email: "Priya@Example.COM", phone: "+91 98765 43210" }),
    ).toEqual({ name: "Priya Sharma", email: "priya@example.com", phone: "9876543210" });
  });

  it("returns null for incomplete/invalid details", () => {
    expect(buildGuestPayload({ name: "Priya", email: "", phone: "9876543210" })).toBeNull();
    expect(buildGuestPayload({})).toBeNull();
    expect(buildGuestPayload()).toBeNull();
  });
});
