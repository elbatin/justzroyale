import { describe, expect, it } from "vitest";
import { computeAllOdds, getOddsFor } from "./lib/sportsDerivedOdds";

const sampleMatch = {
  matchId: 1,
  homeOdds: 2.12,
  drawOdds: 3.4,
  awayOdds: 3.2,
  bttsYesOdds: 1.85,
  bttsNoOdds: 1.95,
};

describe("sportsDerivedOdds / getOddsFor", () => {
  it("maps 1X2 bet types to homeOdds/drawOdds/awayOdds (regression: placeBet)", () => {
    const all = computeAllOdds(sampleMatch);
    expect(all).not.toBeNull();
    expect(getOddsFor(all, "home")).toBeCloseTo(2.12, 4);
    expect(getOddsFor(all, "draw")).toBeCloseTo(3.4, 4);
    expect(getOddsFor(all, "away")).toBeCloseTo(3.2, 4);
  });

  it("maps btts_yes / btts_no to bttsYesOdds / bttsNoOdds", () => {
    const all = computeAllOdds(sampleMatch);
    expect(all).not.toBeNull();
    expect(getOddsFor(all, "btts_yes")).toBeCloseTo(1.85, 4);
    expect(getOddsFor(all, "btts_no")).toBeCloseTo(1.95, 4);
  });

  it("returns derived markets by key name", () => {
    const all = computeAllOdds(sampleMatch);
    expect(all).not.toBeNull();
    expect(getOddsFor(all, "dc_1x")).toBeGreaterThan(1);
    expect(getOddsFor(all, "over25")).toBeGreaterThan(1);
  });

  it("returns 0 when computeAllOdds is null", () => {
    expect(getOddsFor(null, "home")).toBe(0);
  });
});
