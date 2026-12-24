import { describe, expect, test } from "bun:test";
import { DailyCap } from "../src/lib/lab/daily-cap";

describe("DailyCap", () => {
  test("emits 50/80/100 alerts once and then denies", () => {
    let now = new Date("2026-12-24T00:00:00Z");
    const cap = new DailyCap({ limit: 10, now: () => now });

    const alerts: number[] = [];
    for (let index = 0; index < 10; index += 1) {
      const result = cap.record();
      expect(result.allowed).toBe(true);
      if (result.alert) alerts.push(result.alert);
    }
    expect(alerts).toEqual([50, 80, 100]);

    const denied = cap.record();
    expect(denied.allowed).toBe(false);
    expect(denied.count).toBe(10);
    expect(denied.alert).toBeUndefined();
  });

  test("resets at UTC midnight", () => {
    let now = new Date("2026-12-24T23:59:00Z");
    const cap = new DailyCap({ limit: 2, now: () => now });
    expect(cap.record().allowed).toBe(true);
    expect(cap.record().allowed).toBe(true);
    expect(cap.record().allowed).toBe(false);

    now = new Date("2026-12-25T00:00:01Z");
    const nextDay = cap.record();
    expect(nextDay.allowed).toBe(true);
    expect(nextDay.count).toBe(1);
    expect(nextDay.alert).toBe(50);
  });
});
