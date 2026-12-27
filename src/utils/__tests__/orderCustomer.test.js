import { describe, it, expect } from "vitest";
import { getOrderCustomer, orderCustomerSearchText } from "../orderCustomer";

describe("getOrderCustomer", () => {
  it("uses populated username for registered orders (admin API shape)", () => {
    const c = getOrderCustomer({
      userId: { username: "Asha", email: "asha@example.com", phone: "9000000001" },
      shippingAddress: { phone: "9000000002" },
    });
    expect(c).toEqual({ name: "Asha", email: "asha@example.com", phone: "9000000002", isGuest: false });
  });

  it("uses guestContact for guest orders and flags guest", () => {
    const c = getOrderCustomer({
      userId: null,
      guestContact: { name: "Meera", email: "meera@example.com", phone: "9000000003" },
      shippingAddress: { phone: "9000000003" },
    });
    expect(c.name).toBe("Meera");
    expect(c.email).toBe("meera@example.com");
    expect(c.isGuest).toBe(true);
  });

  it("falls back to shipping name, then flat fields, then email", () => {
    expect(getOrderCustomer({ userId: null, shippingAddress: { fullName: "Ship Name" } }).name).toBe("Ship Name");
    expect(getOrderCustomer({ customerName: "Flat Name" }).name).toBe("Flat Name");
    expect(getOrderCustomer({ userId: { email: "only@example.com" } }).name).toBe("only@example.com");
  });

  it("returns Unknown only when nothing exists", () => {
    expect(getOrderCustomer({ userId: null }).name).toBe("Unknown");
    expect(getOrderCustomer(null).name).toBe("Unknown");
  });

  it("search text includes guest name/email/phone", () => {
    const text = orderCustomerSearchText({
      userId: null,
      guestContact: { name: "Meera", email: "meera@example.com", phone: "9000000003" },
    });
    expect(text).toContain("meera");
    expect(text).toContain("meera@example.com");
    expect(text).toContain("9000000003");
  });
});
