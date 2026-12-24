import { describe, expect, test } from "bun:test";
import { requiresFullPageNavigation } from "../src/lib/lab/navigation";

describe("full-page navigation helper", () => {
  test("matches the cross-origin isolated NeuralCode route", () => {
    expect(requiresFullPageNavigation("/lab/neuralcode")).toBe(true);
    expect(requiresFullPageNavigation("/lab/neuralcode?live=closed")).toBe(true);
    expect(requiresFullPageNavigation("/lab/neuralcode#replay")).toBe(true);
    expect(
      requiresFullPageNavigation("https://example.com/lab/neuralcode"),
    ).toBe(true);
  });

  test("leaves other lab and external routes to client navigation", () => {
    expect(requiresFullPageNavigation("/lab")).toBe(false);
    expect(requiresFullPageNavigation("/lab/my-fast-rlm")).toBe(false);
    expect(requiresFullPageNavigation("/lab/always-on-agent")).toBe(false);
    expect(requiresFullPageNavigation("/lab/neuralcode-extra")).toBe(false);
    expect(requiresFullPageNavigation("https://github.com/x/y")).toBe(false);
  });
});
