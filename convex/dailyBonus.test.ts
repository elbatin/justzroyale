import { describe, it, expect } from 'vitest';
import { calculateDailyBonus } from './dailyBonus';

/**
 * Unit tests for Daily Bonus System
 * 
 * Tests Requirements: 3.4, 3.5, 4.8, 4.9, 4.10, 4.11
 * Tests Property 16: Günlük Bonus Hesaplama
 */
describe('Daily Bonus Calculation (Requirements 3.4, 4.8-4.11)', () => {
  describe('calculateDailyBonus - Base Bonus', () => {
    it('should calculate base bonus for day 1', () => {
      expect(calculateDailyBonus(1, 5)).toBe(100);
    });

    it('should calculate base bonus for day 2', () => {
      expect(calculateDailyBonus(2, 5)).toBe(150);
    });

    it('should calculate base bonus for day 3', () => {
      expect(calculateDailyBonus(3, 5)).toBe(200);
    });

    it('should calculate base bonus for day 4', () => {
      expect(calculateDailyBonus(4, 5)).toBe(250);
    });

    it('should calculate base bonus for day 5', () => {
      expect(calculateDailyBonus(5, 5)).toBe(300);
    });

    it('should calculate base bonus for day 6', () => {
      expect(calculateDailyBonus(6, 5)).toBe(400);
    });

    it('should calculate base bonus for day 7', () => {
      expect(calculateDailyBonus(7, 5)).toBe(500);
    });

    it('should cap at day 7 bonus for streaks longer than 7 days', () => {
      // Streak continues but bonus stays at day 7 maximum
      expect(calculateDailyBonus(8, 5)).toBe(500);
      expect(calculateDailyBonus(9, 5)).toBe(500);
      expect(calculateDailyBonus(14, 5)).toBe(500);
      expect(calculateDailyBonus(15, 5)).toBe(500);
    });
  });

  describe('calculateDailyBonus - Level 10 Bonus (+10%)', () => {
    it('should apply 10% bonus at level 10', () => {
      expect(calculateDailyBonus(1, 10)).toBe(110); // 100 * 1.10
      expect(calculateDailyBonus(2, 10)).toBe(165); // 150 * 1.10
      expect(calculateDailyBonus(7, 10)).toBe(550); // 500 * 1.10
    });

    it('should apply 10% bonus at level 15', () => {
      expect(calculateDailyBonus(1, 15)).toBe(110);
    });
  });

  describe('calculateDailyBonus - Level 16 Bonus (+25%)', () => {
    it('should apply 25% bonus at level 16', () => {
      expect(calculateDailyBonus(1, 16)).toBe(137); // 100 * 1.10 * 1.25 = 137.5 -> 137
      expect(calculateDailyBonus(2, 16)).toBe(206); // 150 * 1.10 * 1.25 = 206.25 -> 206
      expect(calculateDailyBonus(7, 16)).toBe(687); // 500 * 1.10 * 1.25 = 687.5 -> 687
    });

    it('should apply 25% bonus at level 20', () => {
      expect(calculateDailyBonus(1, 20)).toBe(137);
    });
  });

  describe('calculateDailyBonus - Level 21 Bonus (+50%)', () => {
    it('should apply 50% bonus at level 21', () => {
      expect(calculateDailyBonus(1, 21)).toBe(206); // 100 * 1.10 * 1.25 * 1.50 = 206.25 -> 206
      expect(calculateDailyBonus(2, 21)).toBe(309); // 150 * 1.10 * 1.25 * 1.50 = 309.375 -> 309
      expect(calculateDailyBonus(7, 21)).toBe(1031); // 500 * 1.10 * 1.25 * 1.50 = 1031.25 -> 1031
    });

    it('should apply 50% bonus at level 30', () => {
      expect(calculateDailyBonus(1, 30)).toBe(206);
    });
  });

  describe('calculateDailyBonus - Level 31 Bonus (+100%)', () => {
    it('should apply 100% bonus at level 31', () => {
      expect(calculateDailyBonus(1, 31)).toBe(412); // 100 * 1.10 * 1.25 * 1.50 * 2.00 = 412.5 -> 412
      expect(calculateDailyBonus(2, 31)).toBe(618); // 150 * 1.10 * 1.25 * 1.50 * 2.00 = 618.75 -> 618
      expect(calculateDailyBonus(7, 31)).toBe(2062); // 500 * 1.10 * 1.25 * 1.50 * 2.00 = 2062.5 -> 2062
    });

    it('should apply 100% bonus at level 41', () => {
      expect(calculateDailyBonus(1, 41)).toBe(412);
    });
  });

  describe('calculateDailyBonus - Edge Cases', () => {
    it('should handle level 1 (no bonuses)', () => {
      expect(calculateDailyBonus(1, 1)).toBe(100);
      expect(calculateDailyBonus(7, 1)).toBe(500);
    });

    it('should handle level 9 (no bonuses)', () => {
      expect(calculateDailyBonus(1, 9)).toBe(100);
    });

    it('should handle very high streak numbers', () => {
      // Streak continues but bonus caps at day 7
      expect(calculateDailyBonus(100, 5)).toBe(500);
      expect(calculateDailyBonus(365, 5)).toBe(500);
    });

    it('should return integer values (floor)', () => {
      // Test that all results are integers
      const result1 = calculateDailyBonus(1, 16);
      const result2 = calculateDailyBonus(2, 21);
      const result3 = calculateDailyBonus(7, 31);
      
      expect(Number.isInteger(result1)).toBe(true);
      expect(Number.isInteger(result2)).toBe(true);
      expect(Number.isInteger(result3)).toBe(true);
    });
  });

  describe('calculateDailyBonus - Comprehensive Level Progression', () => {
    it('should correctly apply cumulative bonuses across all level thresholds', () => {
      // Level 1-9: No bonus
      expect(calculateDailyBonus(1, 1)).toBe(100);
      expect(calculateDailyBonus(1, 9)).toBe(100);
      
      // Level 10-15: +10%
      expect(calculateDailyBonus(1, 10)).toBe(110);
      expect(calculateDailyBonus(1, 15)).toBe(110);
      
      // Level 16-20: +10% +25%
      expect(calculateDailyBonus(1, 16)).toBe(137);
      expect(calculateDailyBonus(1, 20)).toBe(137);
      
      // Level 21-30: +10% +25% +50%
      expect(calculateDailyBonus(1, 21)).toBe(206);
      expect(calculateDailyBonus(1, 30)).toBe(206);
      
      // Level 31+: +10% +25% +50% +100%
      expect(calculateDailyBonus(1, 31)).toBe(412);
      expect(calculateDailyBonus(1, 40)).toBe(412);
      expect(calculateDailyBonus(1, 41)).toBe(412);
    });
  });

  describe('calculateDailyBonus - Real World Scenarios', () => {
    it('should calculate correct bonus for new player on day 1', () => {
      const newPlayerBonus = calculateDailyBonus(1, 1);
      expect(newPlayerBonus).toBe(100);
    });

    it('should calculate correct bonus for mid-level player with 7-day streak', () => {
      const midLevelBonus = calculateDailyBonus(7, 16);
      expect(midLevelBonus).toBe(687);
    });

    it('should calculate correct bonus for VIP player (level 31+) with 7-day streak', () => {
      const vipBonus = calculateDailyBonus(7, 31);
      expect(vipBonus).toBe(2062);
    });

    it('should calculate correct bonus for max level player on day 1 after streak reset', () => {
      const maxLevelBonus = calculateDailyBonus(1, 41);
      expect(maxLevelBonus).toBe(412);
    });
  });
});
