import { beforeAll, describe, expect, it, vi } from "vitest";
import { calculateCrashPoint, getMultiplierAtTime } from "./aviator";

describe("aviator math", () => {
  beforeAll(() => {
    vi.stubEnv(
      "AVIATOR_HMAC_SECRET",
      "test-aviator-hmac-secret-key-at-least-32-characters-long"
    );
  });

  it("keeps crash point inside allowed bounds", () => {
    const cp = calculateCrashPoint("0123456789abcdef".repeat(4));
    expect(cp).toBeGreaterThanOrEqual(1);
    expect(cp).toBeLessThanOrEqual(1000);
  });

  it("multiplier starts at one and grows", () => {
    expect(getMultiplierAtTime(0)).toBe(1);
    expect(getMultiplierAtTime(5000)).toBeGreaterThan(1);
  });
});
