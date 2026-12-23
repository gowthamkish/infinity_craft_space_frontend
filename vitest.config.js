import { defineConfig } from "vitest/config";

// Pure-logic tests only (no DOM): coupon maths, filter-param mapping,
// validation, formatters and cart reducers.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.js"],
  },
});
