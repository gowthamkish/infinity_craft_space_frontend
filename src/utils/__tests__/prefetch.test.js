import { describe, it, expect, vi } from "vitest";
import { prefetchProduct, preloadRouteChunk, scheduleIdlePrefetch } from "../prefetch";

describe("prefetchProduct", () => {
  it("dispatches an RTK Query prefetch for a product id", () => {
    const dispatch = vi.fn();
    prefetchProduct(dispatch, "abc123");
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(typeof dispatch.mock.calls[0][0]).toBe("function"); // thunk
  });

  it("does nothing without an id", () => {
    const dispatch = vi.fn();
    prefetchProduct(dispatch, null);
    prefetchProduct(dispatch, undefined);
    expect(dispatch).not.toHaveBeenCalled();
  });
});

describe("preloadRouteChunk", () => {
  it("ignores unknown route names", () => {
    expect(() => preloadRouteChunk("nope")).not.toThrow();
  });
});

describe("scheduleIdlePrefetch", () => {
  it("is a no-op without a window (SSR/tests) and returns a cancel fn", () => {
    const cancel = scheduleIdlePrefetch();
    expect(typeof cancel).toBe("function");
    expect(() => cancel()).not.toThrow();
  });
});
