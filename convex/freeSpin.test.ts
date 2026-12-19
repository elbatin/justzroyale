import { describe, it, expect } from 'vitest';

/**
 * Unit tests for Free Spin System
 * 
 * Tests Requirements: 3.6, 3.7
 * Tests Property 18: Ücretsiz Spin Aralığı
 */

/**
 * Helper function to get free spin cooldown duration based on user role
 * (Extracted from freeSpin.ts for testing)
 */
function getFreeSpinCooldown(userRole: string): number {
  // VIP users get free spin every 2 hours
  if (userRole === "vip" || userRole === "moderator" || userRole === "admin" || userRole === "super_admin") {
    return 2 * 60 * 60 * 1000; // 2 hours in milliseconds
  }
  
  // Standard users get free spin every 4 hours
  return 4 * 60 * 60 * 1000; // 4 hours in milliseconds
}

/**
 * Helper function to check if free spin is available
 */
function isFreeSpinAvailable(lastFreeSpinAt: number | undefined, userRole: string): boolean {
  if (!lastFreeSpinAt) {
    return true;
  }

  const now = Date.now();
  const cooldown = getFreeSpinCooldown(userRole);
  const timeSinceLast = now - lastFreeSpinAt;

  return timeSinceLast >= cooldown;
}

/**
 * Helper function to calculate time until next free spin
 */
function getTimeUntilNextFreeSpin(lastFreeSpinAt: number | undefined, userRole: string): number {
  if (!lastFreeSpinAt) {
    return 0;
  }

  const now = Date.now();
  const cooldown = getFreeSpinCooldown(userRole);
  const timeSinceLast = now - lastFreeSpinAt;

  if (timeSinceLast >= cooldown) {
    return 0;
  }

  return cooldown - timeSinceLast;
}

describe('Free Spin System (Requirements 3.6, 3.7)', () => {
  describe('getFreeSpinCooldown - Cooldown Duration', () => {
    it('should return 4 hours for standard users', () => {
      const cooldown = getFreeSpinCooldown('user');
      const fourHours = 4 * 60 * 60 * 1000;
      
      expect(cooldown).toBe(fourHours);
    });

    it('should return 2 hours for VIP users', () => {
      const cooldown = getFreeSpinCooldown('vip');
      const twoHours = 2 * 60 * 60 * 1000;
      
      expect(cooldown).toBe(twoHours);
    });

    it('should return 2 hours for moderators', () => {
      const cooldown = getFreeSpinCooldown('moderator');
      const twoHours = 2 * 60 * 60 * 1000;
      
      expect(cooldown).toBe(twoHours);
    });

    it('should return 2 hours for admins', () => {
      const cooldown = getFreeSpinCooldown('admin');
      const twoHours = 2 * 60 * 60 * 1000;
      
      expect(cooldown).toBe(twoHours);
    });

    it('should return 2 hours for super_admins', () => {
      const cooldown = getFreeSpinCooldown('super_admin');
      const twoHours = 2 * 60 * 60 * 1000;
      
      expect(cooldown).toBe(twoHours);
    });
  });

  describe('isFreeSpinAvailable - Availability Check', () => {
    it('should return true for new user (no lastFreeSpinAt)', () => {
      const available = isFreeSpinAvailable(undefined, 'user');
      
      expect(available).toBe(true);
    });

    it('should return false for standard user within 4 hour cooldown', () => {
      const threeHoursAgo = Date.now() - (3 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(threeHoursAgo, 'user');
      
      expect(available).toBe(false);
    });

    it('should return true for standard user after 4 hour cooldown', () => {
      const fourHoursAgo = Date.now() - (4 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(fourHoursAgo, 'user');
      
      expect(available).toBe(true);
    });

    it('should return true for standard user after more than 4 hours', () => {
      const fiveHoursAgo = Date.now() - (5 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(fiveHoursAgo, 'user');
      
      expect(available).toBe(true);
    });

    it('should return false for VIP user within 2 hour cooldown', () => {
      const oneHourAgo = Date.now() - (1 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(oneHourAgo, 'vip');
      
      expect(available).toBe(false);
    });

    it('should return true for VIP user after 2 hour cooldown', () => {
      const twoHoursAgo = Date.now() - (2 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(twoHoursAgo, 'vip');
      
      expect(available).toBe(true);
    });

    it('should return true for VIP user after more than 2 hours', () => {
      const threeHoursAgo = Date.now() - (3 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(threeHoursAgo, 'vip');
      
      expect(available).toBe(true);
    });
  });

  describe('getTimeUntilNextFreeSpin - Time Calculation', () => {
    it('should return 0 for new user', () => {
      const timeUntilNext = getTimeUntilNextFreeSpin(undefined, 'user');
      
      expect(timeUntilNext).toBe(0);
    });

    it('should return remaining time for standard user within cooldown', () => {
      const threeHoursAgo = Date.now() - (3 * 60 * 60 * 1000);
      const timeUntilNext = getTimeUntilNextFreeSpin(threeHoursAgo, 'user');
      
      const oneHour = 1 * 60 * 60 * 1000;
      // Should be approximately 1 hour remaining (with small tolerance for test execution time)
      expect(timeUntilNext).toBeGreaterThan(oneHour - 1000);
      expect(timeUntilNext).toBeLessThanOrEqual(oneHour);
    });

    it('should return 0 for standard user after cooldown', () => {
      const fourHoursAgo = Date.now() - (4 * 60 * 60 * 1000);
      const timeUntilNext = getTimeUntilNextFreeSpin(fourHoursAgo, 'user');
      
      expect(timeUntilNext).toBe(0);
    });

    it('should return remaining time for VIP user within cooldown', () => {
      const oneHourAgo = Date.now() - (1 * 60 * 60 * 1000);
      const timeUntilNext = getTimeUntilNextFreeSpin(oneHourAgo, 'vip');
      
      const oneHour = 1 * 60 * 60 * 1000;
      // Should be approximately 1 hour remaining
      expect(timeUntilNext).toBeGreaterThan(oneHour - 1000);
      expect(timeUntilNext).toBeLessThanOrEqual(oneHour);
    });

    it('should return 0 for VIP user after cooldown', () => {
      const twoHoursAgo = Date.now() - (2 * 60 * 60 * 1000);
      const timeUntilNext = getTimeUntilNextFreeSpin(twoHoursAgo, 'vip');
      
      expect(timeUntilNext).toBe(0);
    });
  });

  describe('Free Spin Cooldown - Edge Cases', () => {
    it('should handle exact cooldown boundary for standard users', () => {
      const exactlyFourHours = Date.now() - (4 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(exactlyFourHours, 'user');
      
      expect(available).toBe(true);
    });

    it('should handle exact cooldown boundary for VIP users', () => {
      const exactlyTwoHours = Date.now() - (2 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(exactlyTwoHours, 'vip');
      
      expect(available).toBe(true);
    });

    it('should handle very recent claim (1 minute ago) for standard users', () => {
      const oneMinuteAgo = Date.now() - (1 * 60 * 1000);
      const available = isFreeSpinAvailable(oneMinuteAgo, 'user');
      
      expect(available).toBe(false);
    });

    it('should handle very recent claim (1 minute ago) for VIP users', () => {
      const oneMinuteAgo = Date.now() - (1 * 60 * 1000);
      const available = isFreeSpinAvailable(oneMinuteAgo, 'vip');
      
      expect(available).toBe(false);
    });

    it('should handle very old claim (24 hours ago) for standard users', () => {
      const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(twentyFourHoursAgo, 'user');
      
      expect(available).toBe(true);
    });

    it('should handle very old claim (24 hours ago) for VIP users', () => {
      const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(twentyFourHoursAgo, 'vip');
      
      expect(available).toBe(true);
    });
  });

  describe('Free Spin Cooldown - Real World Scenarios', () => {
    it('should correctly determine availability for new standard user', () => {
      const available = isFreeSpinAvailable(undefined, 'user');
      const timeUntilNext = getTimeUntilNextFreeSpin(undefined, 'user');
      
      expect(available).toBe(true);
      expect(timeUntilNext).toBe(0);
    });

    it('should correctly determine availability for standard user who claimed 2 hours ago', () => {
      const twoHoursAgo = Date.now() - (2 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(twoHoursAgo, 'user');
      const timeUntilNext = getTimeUntilNextFreeSpin(twoHoursAgo, 'user');
      
      expect(available).toBe(false);
      expect(timeUntilNext).toBeGreaterThan(0);
    });

    it('should correctly determine availability for VIP user who claimed 1 hour ago', () => {
      const oneHourAgo = Date.now() - (1 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(oneHourAgo, 'vip');
      const timeUntilNext = getTimeUntilNextFreeSpin(oneHourAgo, 'vip');
      
      expect(available).toBe(false);
      expect(timeUntilNext).toBeGreaterThan(0);
    });

    it('should correctly determine availability for VIP user who claimed 3 hours ago', () => {
      const threeHoursAgo = Date.now() - (3 * 60 * 60 * 1000);
      const available = isFreeSpinAvailable(threeHoursAgo, 'vip');
      const timeUntilNext = getTimeUntilNextFreeSpin(threeHoursAgo, 'vip');
      
      expect(available).toBe(true);
      expect(timeUntilNext).toBe(0);
    });
  });

  describe('Free Spin Cooldown - Role Comparison', () => {
    it('should give VIP users shorter cooldown than standard users', () => {
      const standardCooldown = getFreeSpinCooldown('user');
      const vipCooldown = getFreeSpinCooldown('vip');
      
      expect(vipCooldown).toBeLessThan(standardCooldown);
      expect(vipCooldown).toBe(standardCooldown / 2);
    });

    it('should allow VIP users to claim more frequently than standard users', () => {
      const twoHoursAgo = Date.now() - (2 * 60 * 60 * 1000);
      
      const standardAvailable = isFreeSpinAvailable(twoHoursAgo, 'user');
      const vipAvailable = isFreeSpinAvailable(twoHoursAgo, 'vip');
      
      expect(standardAvailable).toBe(false); // Still in cooldown
      expect(vipAvailable).toBe(true); // Cooldown expired
    });
  });
});
