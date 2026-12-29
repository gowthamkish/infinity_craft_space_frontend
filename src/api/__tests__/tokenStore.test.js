import { describe, it, expect, beforeEach } from "vitest";
import {
  setAccessToken,
  getAccessToken,
  clearAccessToken,
} from "../tokenStore";

describe("tokenStore (memory-only access token)", () => {
  beforeEach(() => clearAccessToken());

  it("holds the token in memory and clears it", () => {
    expect(getAccessToken()).toBeNull();
    setAccessToken("abc");
    expect(getAccessToken()).toBe("abc");
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });

  it("treats empty values as no token", () => {
    setAccessToken("abc");
    setAccessToken(null);
    expect(getAccessToken()).toBeNull();
    setAccessToken("");
    expect(getAccessToken()).toBeNull();
  });
});
