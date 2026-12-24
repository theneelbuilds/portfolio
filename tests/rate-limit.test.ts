import { describe, expect, test } from "bun:test";
import { RateLimiter } from "../src/lib/lab/rate-limit";

describe("RateLimiter", () => {
  test("allows up to the limit within the window, then blocks", () => {
    const limiter = new RateLimiter({ limit: 3, windowMs: 1000 });
    const now = 10_000;
    expect(limiter.check("ip-a", now).allowed).toBe(true);
    expect(limiter.check("ip-a", now + 100).allowed).toBe(true);
    const third = limiter.check("ip-a", now + 200);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);

    const blocked = limiter.check("ip-a", now + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
  });

  test("isolates keys and resets after the window", () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 1000 });
    expect(limiter.check("ip-a", 1000).allowed).toBe(true);
    expect(limiter.check("ip-b", 1000).allowed).toBe(true);
    expect(limiter.check("ip-a", 1500).allowed).toBe(false);
    expect(limiter.check("ip-a", 2001).allowed).toBe(true);
  });

  test("reset clears all buckets", () => {
    const limiter = new RateLimiter({ limit: 1, windowMs: 60_000 });
    expect(limiter.check("ip-a", 1000).allowed).toBe(true);
    expect(limiter.check("ip-a", 1001).allowed).toBe(false);
    limiter.reset();
    expect(limiter.check("ip-a", 1002).allowed).toBe(true);
  });
});
