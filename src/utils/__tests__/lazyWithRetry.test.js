import { describe, it, expect } from "vitest";
import { isChunkLoadError, shouldReloadForChunkError } from "../lazyWithRetry";

describe("isChunkLoadError", () => {
  it("detects stale chunk failures across browsers", () => {
    expect(isChunkLoadError(new Error("Failed to fetch dynamically imported module: https://x/assets/Cart-abc.js"))).toBe(true);
    expect(isChunkLoadError(new Error("error loading dynamically imported module"))).toBe(true);
    expect(isChunkLoadError(new Error("Importing a module script failed."))).toBe(true);
    const chunkError = new Error("Loading chunk 42 failed.");
    chunkError.name = "ChunkLoadError";
    expect(isChunkLoadError(chunkError)).toBe(true);
  });

  it("does not match ordinary runtime errors", () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });
});

describe("shouldReloadForChunkError", () => {
  it("reloads first time, then guards against loops for a minute", () => {
    const now = 1_000_000;
    expect(shouldReloadForChunkError(null, now)).toBe(true);
    expect(shouldReloadForChunkError(String(now - 5_000), now)).toBe(false);
    expect(shouldReloadForChunkError(String(now - 61_000), now)).toBe(true);
  });
});
