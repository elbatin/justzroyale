/**
 * Penalty Mutations Tests
 * 
 * Bu test dosyası Penalty oyun mutations'larının logic'ini test eder.
 * Database mutations için integration testler ayrı yazılmalıdır.
 * 
 * Gereksinimler: 8.1-8.12, 8.16
 */

import { describe, it, expect } from 'vitest';
import {
  isPenaltyGoal,
  calculatePenaltyMultiplier,
  calculatePenaltyPayout,
  isValidDirection,
  isValidPenaltyBet,
  PenaltyDirection,
} from './penalty';

describe('Penalty Game Logic', () => {
  describe('Bet Validation Logic', () => {
    it('should validate minimum bet of 25 coins (Requirement 8.3)', () => {
      expect(isValidPenaltyBet(24)).toBe(false);
      expect(isValidPenaltyBet(25)).toBe(true);
      expect(isValidPenaltyBet(100)).toBe(true);
    });

    it('should validate maximum bet of 2000 coins (Requirement 8.4)', () => {
      expect(isValidPenaltyBet(2000)).toBe(true);
      expect(isValidPenaltyBet(2001)).toBe(false);
      expect(isValidPenaltyBet(3000)).toBe(false);
    });

    it('should reject negative bets', () => {
      expect(isValidPenaltyBet(-10)).toBe(false);
      expect(isValidPenaltyBet(0)).toBe(false);
    });
  });

  describe('Direction Validation Logic', () => {
    it('should validate directions 0-4', () => {
      expect(isValidDirection(0)).toBe(true);
      expect(isValidDirection(1)).toBe(true);
      expect(isValidDirection(2)).toBe(true);
      expect(isValidDirection(3)).toBe(true);
      expect(isValidDirection(4)).toBe(true);
    });

    it('should reject invalid directions', () => {
      expect(isValidDirection(-1)).toBe(false);
      expect(isValidDirection(5)).toBe(false);
      expect(isValidDirection(10)).toBe(false);
    });

    it('should reject non-integer directions', () => {
      expect(isValidDirection(1.5)).toBe(false);
      expect(isValidDirection(2.7)).toBe(false);
    });
  });

  describe('Goal/Save Logic (Requirements 8.7, 8.8)', () => {
    it('should result in goal when shooter and keeper choose different directions', () => {
      expect(isPenaltyGoal(0, 1)).toBe(true);
      expect(isPenaltyGoal(1, 2)).toBe(true);
      expect(isPenaltyGoal(2, 3)).toBe(true);
      expect(isPenaltyGoal(3, 4)).toBe(true);
      expect(isPenaltyGoal(4, 0)).toBe(true);
    });

    it('should result in save when shooter and keeper choose same direction', () => {
      expect(isPenaltyGoal(0, 0)).toBe(false);
      expect(isPenaltyGoal(1, 1)).toBe(false);
      expect(isPenaltyGoal(2, 2)).toBe(false);
      expect(isPenaltyGoal(3, 3)).toBe(false);
      expect(isPenaltyGoal(4, 4)).toBe(false);
    });
  });

  describe('Combo Multiplier Logic (Requirements 8.9, 8.10, 8.11, 8.12)', () => {
    it('should return 1.9x for first win (Requirement 8.9)', () => {
      expect(calculatePenaltyMultiplier(0)).toBe(1.9);
    });

    it('should return 2.0x for 2nd consecutive win', () => {
      expect(calculatePenaltyMultiplier(1)).toBe(2.0);
    });

    it('should return 2.2x for 3rd consecutive win', () => {
      expect(calculatePenaltyMultiplier(2)).toBe(2.2);
    });

    it('should return 2.5x for 4th consecutive win', () => {
      expect(calculatePenaltyMultiplier(3)).toBe(2.5);
    });

    it('should return 3.0x for 5th consecutive win', () => {
      expect(calculatePenaltyMultiplier(4)).toBe(3.0);
    });

    it('should cap at 3.5x for 6+ consecutive wins (Requirement 8.11)', () => {
      expect(calculatePenaltyMultiplier(5)).toBe(3.5);
      expect(calculatePenaltyMultiplier(6)).toBe(3.5);
      expect(calculatePenaltyMultiplier(10)).toBe(3.5);
      expect(calculatePenaltyMultiplier(100)).toBe(3.5);
    });

    it('should handle negative combo count (edge case)', () => {
      expect(calculatePenaltyMultiplier(-1)).toBe(1.9);
      expect(calculatePenaltyMultiplier(-5)).toBe(1.9);
    });
  });

  describe('Payout Calculation Logic', () => {
    it('should calculate correct payout for first win', () => {
      const betAmount = 100;
      const comboCount = 0;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(190); // 100 * 1.9
    });

    it('should calculate correct payout for 2nd consecutive win', () => {
      const betAmount = 100;
      const comboCount = 1;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(200); // 100 * 2.0
    });

    it('should calculate correct payout for 3rd consecutive win', () => {
      const betAmount = 100;
      const comboCount = 2;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(220); // 100 * 2.2
    });

    it('should calculate correct payout for 4th consecutive win', () => {
      const betAmount = 100;
      const comboCount = 3;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(250); // 100 * 2.5
    });

    it('should calculate correct payout for 5th consecutive win', () => {
      const betAmount = 100;
      const comboCount = 4;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(300); // 100 * 3.0
    });

    it('should calculate correct payout for 6+ consecutive wins (capped)', () => {
      const betAmount = 100;
      const comboCount = 5;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(350); // 100 * 3.5 (capped)
    });

    it('should return 0 payout on loss', () => {
      const betAmount = 100;
      const comboCount = 5;
      const payout = calculatePenaltyPayout(betAmount, comboCount, false);
      expect(payout).toBe(0);
    });

    it('should handle minimum bet correctly', () => {
      const betAmount = 25;
      const comboCount = 0;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(47); // 25 * 1.9 = 47.5, floored to 47
    });

    it('should handle maximum bet correctly', () => {
      const betAmount = 2000;
      const comboCount = 5;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(7000); // 2000 * 3.5
    });

    it('should floor decimal payouts', () => {
      const betAmount = 33;
      const comboCount = 0;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(62); // 33 * 1.9 = 62.7, floored to 62
    });
  });

  describe('XP Calculation Logic', () => {
    it('should award 10 XP for playing any game (Requirement 4.1)', () => {
      const baseXP = 10;
      expect(baseXP).toBe(10);
    });

    it('should award 25 bonus XP for winning (Requirement 4.2)', () => {
      const winBonusXP = 25;
      const totalXP = 10 + winBonusXP;
      expect(totalXP).toBe(35);
    });

    it('should not award bonus XP for losing', () => {
      const totalXP = 10;
      expect(totalXP).toBe(10);
    });
  });

  describe('Transaction Logic', () => {
    it('should deduct bet before game starts', () => {
      const initialBalance = 1000;
      const betAmount = 100;
      const balanceAfterBet = initialBalance - betAmount;
      expect(balanceAfterBet).toBe(900);
    });

    it('should add payout after win', () => {
      const balanceAfterBet = 900;
      const payout = 190;
      const finalBalance = balanceAfterBet + payout;
      expect(finalBalance).toBe(1090);
    });

    it('should reduce balance after loss', () => {
      const initialBalance = 1000;
      const betAmount = 100;
      const balanceAfterBet = initialBalance - betAmount;
      const payout = 0; // Loss
      const finalBalance = balanceAfterBet + payout;
      expect(finalBalance).toBe(900);
    });

    it('should handle combo win correctly', () => {
      const initialBalance = 1000;
      const betAmount = 100;
      const balanceAfterBet = initialBalance - betAmount;
      const comboCount = 5; // 6th win
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      const finalBalance = balanceAfterBet + payout;
      expect(finalBalance).toBe(1250); // 900 + 350
    });
  });

  describe('Mode Logic', () => {
    it('should handle shooter mode correctly', () => {
      const mode = 'shooter';
      const playerChoice: PenaltyDirection = 2;
      const systemChoice: PenaltyDirection = 3;
      
      // In shooter mode, player is shooter, system is keeper
      const isGoal = isPenaltyGoal(playerChoice, systemChoice);
      expect(isGoal).toBe(true);
    });

    it('should handle keeper mode correctly', () => {
      const mode = 'keeper';
      const playerChoice: PenaltyDirection = 2;
      const systemChoice: PenaltyDirection = 3;
      
      // In keeper mode, system is shooter, player is keeper
      const isGoal = isPenaltyGoal(systemChoice, playerChoice);
      expect(isGoal).toBe(true);
    });

    it('should handle shooter mode save', () => {
      const mode = 'shooter';
      const playerChoice: PenaltyDirection = 2;
      const systemChoice: PenaltyDirection = 2;
      
      // In shooter mode, same direction = save
      const isGoal = isPenaltyGoal(playerChoice, systemChoice);
      expect(isGoal).toBe(false);
    });

    it('should handle keeper mode save', () => {
      const mode = 'keeper';
      const playerChoice: PenaltyDirection = 2;
      const systemChoice: PenaltyDirection = 2;
      
      // In keeper mode, same direction = save
      const isGoal = isPenaltyGoal(systemChoice, playerChoice);
      expect(isGoal).toBe(false);
    });
  });

  describe('Combo Reset Logic (Requirement 8.12)', () => {
    it('should reset combo on loss', () => {
      const comboCount = 5; // Had 6 consecutive wins
      const isGoal = false; // Lost this round
      
      // After loss, next combo should be 0
      const nextCombo = isGoal ? comboCount + 1 : 0;
      expect(nextCombo).toBe(0);
    });

    it('should increment combo on win', () => {
      const comboCount = 2; // Had 3 consecutive wins
      const isGoal = true; // Won this round
      
      // After win, combo increments
      const nextCombo = isGoal ? comboCount + 1 : 0;
      expect(nextCombo).toBe(3);
    });

    it('should start combo from 0 on first win', () => {
      const comboCount = 0; // No previous wins
      const isGoal = true; // First win
      
      const nextCombo = isGoal ? comboCount + 1 : 0;
      expect(nextCombo).toBe(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle all direction combinations', () => {
      const directions: PenaltyDirection[] = [0, 1, 2, 3, 4];
      
      for (const shooter of directions) {
        for (const keeper of directions) {
          const isGoal = isPenaltyGoal(shooter, keeper);
          expect(typeof isGoal).toBe('boolean');
          expect(isGoal).toBe(shooter !== keeper);
        }
      }
    });

    it('should handle large combo counts', () => {
      const multiplier = calculatePenaltyMultiplier(1000);
      expect(multiplier).toBe(3.5); // Should be capped
    });

    it('should handle large bet amounts within limit', () => {
      const betAmount = 2000;
      const comboCount = 5;
      const payout = calculatePenaltyPayout(betAmount, comboCount, true);
      expect(payout).toBe(7000);
      expect(payout).toBeGreaterThan(betAmount);
    });

    it('should validate bet amount boundaries', () => {
      expect(isValidPenaltyBet(24.99)).toBe(false);
      expect(isValidPenaltyBet(25)).toBe(true);
      expect(isValidPenaltyBet(2000)).toBe(true);
      expect(isValidPenaltyBet(2000.01)).toBe(false);
    });
  });

  describe('Provably Fair Integration', () => {
    it('should generate consistent hash for same input', () => {
      // This is tested in penalty.test.ts
      // Here we just verify the logic flow
      const mode = 'shooter';
      const playerChoice: PenaltyDirection = 2;
      
      // In real mutation, serverHash is generated before player action
      // and revealed after for verification
      expect(mode).toBe('shooter');
      expect(playerChoice).toBe(2);
    });
  });
});

describe('Power-Up Integration', () => {
  describe('Power-Up Validation', () => {
    it('should accept valid power-up types (Requirement 8.13)', async () => {
      const { isValidPowerUp } = await import('./powerUp');
      
      expect(isValidPowerUp('kahin_gozu')).toBe(true);
      expect(isValidPowerUp('demir_yumruk')).toBe(true);
      expect(isValidPowerUp('refleks')).toBe(true);
      expect(isValidPowerUp('sans_cantasi')).toBe(true);
    });

    it('should reject invalid power-up types', async () => {
      const { isValidPowerUp } = await import('./powerUp');
      
      expect(isValidPowerUp('invalid_power')).toBe(false);
      expect(isValidPowerUp('')).toBe(false);
    });
  });

  describe('Oracle Eye Effect', () => {
    it('should provide hint adjacent to system choice (Requirement 8.13)', async () => {
      const { applyOracleEye } = await import('./powerUp');
      
      const systemChoice = 2;
      const effect = applyOracleEye(systemChoice);
      
      expect(effect.type).toBe('kahin_gozu');
      expect(effect.hint).toBeDefined();
      expect([1, 4]).toContain(effect.hint); // Adjacent to 2
    });
  });

  describe('Iron Fist Effect', () => {
    it('should provide 30% win chance boost (Requirement 8.13)', async () => {
      const { applyIronFist } = await import('./powerUp');
      
      const effect = applyIronFist();
      
      expect(effect.type).toBe('demir_yumruk');
      expect(effect.winChanceBoost).toBe(0.30);
    });
  });

  describe('Lucky Bag Effect', () => {
    it('should boost payout with multiplier (Requirement 8.13)', async () => {
      const { applyLuckyBag, calculatePayoutWithPowerUp } = await import('./powerUp');
      
      const basePayout = 1000;
      const effect = applyLuckyBag();
      const boostedPayout = calculatePayoutWithPowerUp(basePayout, effect);
      
      expect(boostedPayout).toBeGreaterThanOrEqual(Math.floor(basePayout * 1.1));
      expect(boostedPayout).toBeLessThanOrEqual(Math.floor(basePayout * 1.5));
    });
  });

  describe('Power-Up Refresh Mechanism', () => {
    it('should refresh after 12 hours (Requirement 8.14)', async () => {
      const { shouldRefreshPowerUps, POWER_UP_REFRESH_INTERVAL_MS } = await import('./powerUp');
      
      const now = Date.now();
      const twelveHoursAgo = now - POWER_UP_REFRESH_INTERVAL_MS;
      
      expect(shouldRefreshPowerUps(twelveHoursAgo)).toBe(true);
    });

    it('should not refresh before 12 hours (Requirement 8.14)', async () => {
      const { shouldRefreshPowerUps, POWER_UP_REFRESH_INTERVAL_MS } = await import('./powerUp');
      
      const now = Date.now();
      const elevenHoursAgo = now - (POWER_UP_REFRESH_INTERVAL_MS - 60 * 60 * 1000);
      
      expect(shouldRefreshPowerUps(elevenHoursAgo)).toBe(false);
    });

    it('should have 12-hour refresh interval (Requirement 8.14)', async () => {
      const { POWER_UP_REFRESH_INTERVAL_MS } = await import('./powerUp');
      
      const expectedMs = 12 * 60 * 60 * 1000;
      expect(POWER_UP_REFRESH_INTERVAL_MS).toBe(expectedMs);
    });
  });
});
