import { describe, it, expect } from "vitest";
import {
  parseGoogleAuthDeepLink,
  googleCallbackRoute,
  generateCodeVerifier,
  codeChallengeFor,
  base64UrlEncode,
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

describe("Google deep-link PKCE binding", () => {
  it("base64url-encodes without padding or unsafe chars", () => {
    expect(base64UrlEncode(new Uint8Array([251, 255, 254]))).toBe("-__-");
  });

  it("generates a 43-char verifier from 32 random bytes", () => {
    const v = generateCodeVerifier(new Uint8Array(32).fill(7));
    expect(v).toHaveLength(43);
    expect(v).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("challenge is the base64url SHA-256 of the verifier (RFC 7636 vector)", async () => {
    // RFC 7636 appendix B test vector
    const challenge = await codeChallengeFor(
      "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
    );
    expect(challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });
});
