/**
 * Power-Up System Tests
 * 
 * Tests for power-up core logic:
 * - Power-up type validation
 * - Oracle Eye hint generation
 * - Iron Fist win chance boost
 * - Reflex effect
 * - Lucky Bag multiplier boost
 * - 12-hour refresh mechanism
 * 
 * Requirements: 8.13, 8.14
 */

import { describe, it, expect } from "vitest";
import {
  isValidPowerUp,
  applyOracleEye,
  applyIronFist,
  applyReflex,
  applyLuckyBag,
  ironFistForcesWin,
  calculatePayoutWithPowerUp,
  shouldRefreshPowerUps,
  POWER_UP_REFRESH_INTERVAL_MS,
  applyPowerUpEffect,
} from "./powerUp";

describe("Power-Up System", () => {
  describe("Power-Up Validation", () => {
    it("should validate correct power-up types", () => {
      expect(isValidPowerUp("kahin_gozu")).toBe(true);
      expect(isValidPowerUp("demir_yumruk")).toBe(true);
      expect(isValidPowerUp("refleks")).toBe(true);
      expect(isValidPowerUp("sans_cantasi")).toBe(true);
    });

    it("should reject invalid power-up types", () => {
      expect(isValidPowerUp("invalid")).toBe(false);
      expect(isValidPowerUp("")).toBe(false);
      expect(isValidPowerUp("random_power")).toBe(false);
    });
  });

  describe("Oracle Eye (Kahin Gözü)", () => {
    it("should provide a hint adjacent to system choice", () => {
      // Test multiple times to ensure hint is always adjacent
      for (let systemChoice = 0; systemChoice <= 4; systemChoice++) {
        const effect = applyOracleEye(systemChoice);
        
        expect(effect.type).toBe("kahin_gozu");
        expect(effect.hint).toBeDefined();
        expect(effect.hint).toBeGreaterThanOrEqual(0);
        expect(effect.hint).toBeLessThanOrEqual(4);
        
        // Hint should be adjacent to system choice
        const adjacencyMap: Record<number, number[]> = {
          0: [1, 3],
          1: [0, 2],
          2: [1, 4],
          3: [0, 4],
          4: [2, 3],
        };
        
        expect(adjacencyMap[systemChoice]).toContain(effect.hint);
      }
    });

    it("should not reveal exact system choice", () => {
      // Run multiple times to ensure hint is never exact
      for (let i = 0; i < 100; i++) {
        const systemChoice = Math.floor(Math.random() * 5);
        const effect = applyOracleEye(systemChoice);
        
        // Hint should never be the exact system choice
        expect(effect.hint).not.toBe(systemChoice);
      }
    });
  });

  describe("Iron Fist (Demir Yumruk)", () => {
    it("should provide 30% win chance boost", () => {
      const effect = applyIronFist();
      
      expect(effect.type).toBe("demir_yumruk");
      expect(effect.winChanceBoost).toBe(0.30);
    });

    it("should force win approximately 30% of the time", () => {
      const trials = 10000;
      let forcedWins = 0;
      
      for (let i = 0; i < trials; i++) {
        if (ironFistForcesWin(0.30)) {
          forcedWins++;
        }
      }
      
      const winRate = forcedWins / trials;
      
      // Should be close to 30% (within 2% margin)
      expect(winRate).toBeGreaterThan(0.28);
      expect(winRate).toBeLessThan(0.32);
    });
  });

  describe("Reflex (Refleks)", () => {
    it("should return reflex effect with no backend logic", () => {
      const effect = applyReflex();
      
      expect(effect.type).toBe("refleks");
      expect(effect.winChanceBoost).toBeUndefined();
      expect(effect.multiplierBoost).toBeUndefined();
      expect(effect.hint).toBeUndefined();
    });
  });

  describe("Lucky Bag (Şans Çantası)", () => {
    it("should provide multiplier boost between 1.1x and 1.5x", () => {
      // Test multiple times to check range
      for (let i = 0; i < 100; i++) {
        const effect = applyLuckyBag();
        
        expect(effect.type).toBe("sans_cantasi");
        expect(effect.multiplierBoost).toBeDefined();
        expect(effect.multiplierBoost!).toBeGreaterThanOrEqual(1.1);
        expect(effect.multiplierBoost!).toBeLessThanOrEqual(1.5);
      }
    });

    it("should apply multiplier boost to payout", () => {
      const basePayout = 1000;
      const effect = applyLuckyBag();
      
      const boostedPayout = calculatePayoutWithPowerUp(basePayout, effect);
      
      expect(boostedPayout).toBeGreaterThanOrEqual(Math.floor(basePayout * 1.1));
      expect(boostedPayout).toBeLessThanOrEqual(Math.floor(basePayout * 1.5));
    });

    it("should return base payout when no power-up effect", () => {
      const basePayout = 1000;
      const result = calculatePayoutWithPowerUp(basePayout);
      
      expect(result).toBe(basePayout);
    });

    it("should return base payout for non-lucky-bag power-ups", () => {
      const basePayout = 1000;
      const ironFistEffect = applyIronFist();
      
      const result = calculatePayoutWithPowerUp(basePayout, ironFistEffect);
      
      expect(result).toBe(basePayout);
    });
  });

  describe("Power-Up Effect Application", () => {
    it("should apply correct effect for each power-up type", () => {
      const systemChoice = 2;
      
      const oracleEffect = applyPowerUpEffect("kahin_gozu", systemChoice);
      expect(oracleEffect.type).toBe("kahin_gozu");
      expect(oracleEffect.hint).toBeDefined();
      
      const ironFistEffect = applyPowerUpEffect("demir_yumruk", systemChoice);
      expect(ironFistEffect.type).toBe("demir_yumruk");
      expect(ironFistEffect.winChanceBoost).toBe(0.30);
      
      const reflexEffect = applyPowerUpEffect("refleks", systemChoice);
      expect(reflexEffect.type).toBe("refleks");
      
      const luckyBagEffect = applyPowerUpEffect("sans_cantasi", systemChoice);
      expect(luckyBagEffect.type).toBe("sans_cantasi");
      expect(luckyBagEffect.multiplierBoost).toBeDefined();
    });
  });

  describe("12-Hour Refresh Mechanism", () => {
    it("should require refresh when no previous refresh", () => {
      expect(shouldRefreshPowerUps(undefined)).toBe(true);
    });

    it("should require refresh after 12 hours", () => {
      const now = Date.now();
      const twelveHoursAgo = now - POWER_UP_REFRESH_INTERVAL_MS;
      
      expect(shouldRefreshPowerUps(twelveHoursAgo)).toBe(true);
    });

    it("should require refresh after more than 12 hours", () => {
      const now = Date.now();
      const thirteenHoursAgo = now - (POWER_UP_REFRESH_INTERVAL_MS + 60 * 60 * 1000);
      
      expect(shouldRefreshPowerUps(thirteenHoursAgo)).toBe(true);
    });

    it("should not require refresh before 12 hours", () => {
      const now = Date.now();
      const elevenHoursAgo = now - (POWER_UP_REFRESH_INTERVAL_MS - 60 * 60 * 1000);
      
      expect(shouldRefreshPowerUps(elevenHoursAgo)).toBe(false);
    });

    it("should not require refresh immediately after refresh", () => {
      const now = Date.now();
      
      expect(shouldRefreshPowerUps(now)).toBe(false);
    });

    it("should have correct refresh interval (12 hours)", () => {
      const expectedMs = 12 * 60 * 60 * 1000;
      expect(POWER_UP_REFRESH_INTERVAL_MS).toBe(expectedMs);
    });
  });

  describe("Edge Cases", () => {
    it("should handle all direction choices for Oracle Eye", () => {
      for (let direction = 0; direction <= 4; direction++) {
        const effect = applyOracleEye(direction);
        expect(effect.hint).toBeGreaterThanOrEqual(0);
        expect(effect.hint).toBeLessThanOrEqual(4);
      }
    });

    it("should handle zero payout with Lucky Bag", () => {
      const effect = applyLuckyBag();
      const result = calculatePayoutWithPowerUp(0, effect);
      
      expect(result).toBe(0);
    });

    it("should floor Lucky Bag payout correctly", () => {
      const basePayout = 100;
      const effect = {
        type: "sans_cantasi" as const,
        multiplierBoost: 1.15,
      };
      
      const result = calculatePayoutWithPowerUp(basePayout, effect);
      
      // 100 * 1.15 = 115, but Math.floor is applied in implementation
      // So we get Math.floor(115) = 115, but with floating point it might be 114.999...
      expect(result).toBe(Math.floor(basePayout * 1.15));
    });
  });
});
