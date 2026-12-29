import { describe, it, expect } from "vitest";
import {
  parseGoogleAuthDeepLink,
  googleCallbackRoute,
} from "../googleAuth";

describe("parseGoogleAuthDeepLink", () => {
  it("extracts the one-time code", () => {
    expect(
      parseGoogleAuthDeepLink("com.infinitycraftspace.app://auth?code=abc123"),
    ).toEqual({ code: "abc123" });
  });

  it("extracts errors", () => {
    expect(
      parseGoogleAuthDeepLink(
        "com.infinitycraftspace.app://auth?error=Google%20sign-in%20was%20cancelled.",
      ),
    ).toEqual({ error: "Google sign-in was cancelled." });
  });

  it("ignores other deep links", () => {
    expect(
      parseGoogleAuthDeepLink("https://infinitycraftspace.com/product/x"),
    ).toBeNull();
    expect(parseGoogleAuthDeepLink("com.infinitycraftspace.app://orders")).toBeNull();
    expect(parseGoogleAuthDeepLink("not a url")).toBeNull();
  });

  it("builds in-app routes", () => {
    expect(googleCallbackRoute({ code: "a b" })).toBe(
      "/auth/google/callback?code=a%20b",
    );
    expect(googleCallbackRoute({ error: "nope" })).toBe(
      "/login?googleError=nope",
    );
    expect(googleCallbackRoute(null)).toBeNull();
  });
});
