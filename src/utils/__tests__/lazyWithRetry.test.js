import { describe, it, expect } from "vitest";
import { isChunkLoadError, shouldReloadForChunkError } from "../lazyWithRetry";

describe("isChunkLoadError", () => {
  it("detects stale chunk failures across browsers", () => {
    expect(isChunkLoadError(new Error("Failed to fetch dynamically imported module: https://x/assets/Cart-abc.js"))).toBe(true);
    expect(isChunkLoadError(new Error("error loading dynamically imported module"))).toBe(true);
    expect(isChunkLoadError(new Error("Importing a module script failed."))).toBe(true);
    // SPA fallback serves index.html (200, text/html) for a deleted chunk:
    expect(isChunkLoadError(new TypeError("Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of \"text/html\"."))).toBe(true);
    expect(isChunkLoadError(new Error("'text/html' is not a valid JavaScript MIME type."))).toBe(true);
    const chunkError = new Error("Loading chunk 42 failed.");
    chunkError.name = "ChunkLoadError";
    expect(isChunkLoadError(chunkError)).toBe(true);
  });

  it("detects CSS/preload chunk failures", () => {
    expect(isChunkLoadError(new Error("Loading CSS chunk 12 failed."))).toBe(true);
    expect(isChunkLoadError(new Error("Unable to preload CSS for /assets/x.css"))).toBe(true);
  });

  it("does not match ordinary runtime errors", () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });
});

describe("shouldReloadForChunkError", () => {
  it("allows repeat reloads across rapid deploys, caps loops", () => {
    const now = 1_000_000;
    expect(shouldReloadForChunkError(null, now)).toBe(true);
    expect(shouldReloadForChunkError([now - 5_000], now)).toBe(true);
    expect(shouldReloadForChunkError([now - 5_000, now - 4_000], now)).toBe(true);
    expect(
      shouldReloadForChunkError([now - 5_000, now - 4_000, now - 3_000], now),
    ).toBe(false);
    // Old reloads outside the window no longer count.
    expect(
      shouldReloadForChunkError(
        [now - 400_000, now - 390_000, now - 380_000],
        now,
      ),
    ).toBe(true);
  });
});
