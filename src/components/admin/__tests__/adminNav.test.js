import { describe, it, expect } from "vitest";
import { ADMIN_NAV_ITEMS } from "../adminNav";

describe("admin navigation (desktop sidebar + mobile drawer)", () => {
  const links = ADMIN_NAV_ITEMS.flatMap((s) => s.links);

  it("covers every admin section, so mobile drawer reaches all of them", () => {
    expect(links.map((l) => l.to)).toEqual([
      "/admin/dashboard", "/admin/analytics",
      "/admin/products", "/admin/addProduct", "/admin/bulkImport", "/admin/categories",
      "/admin/orders", "/admin/users", "/admin/notifications", "/admin/moderation",
      "/admin/blog", "/admin/instagram", "/admin/seo", "/admin/marketing",
    ]);
  });

  it("has unique routes and a label + icon for every link", () => {
    expect(new Set(links.map((l) => l.to)).size).toBe(links.length);
    for (const l of links) {
      expect(l.label).toBeTruthy();
      expect(typeof l.icon).toBe("function");
    }
  });
});
