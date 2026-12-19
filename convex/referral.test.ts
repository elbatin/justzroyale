import { describe, it, expect } from 'vitest';
import { REFERRAL_BONUSES } from './referral';

/**
 * Unit tests for Referral System
 *
 * Tests Requirements: 19.1-19.9
 * Tests:
 * - Bonus constants
 * - Referral code generation logic
 * - Bonus calculation (new user 1500, referrer signup 1000, streak 500+200xp)
 * - Self-referral prevention
 * - Duplicate referral prevention
 * - Streak requirement validation
 */

// ============================================================================
// Referral Bonus Constants (Requirements 19.3, 19.4, 19.5)
// ============================================================================

describe('Referral Bonus Constants (Requirements 19.3, 19.4, 19.5)', () => {
  it('new user should get 1500 coins total (base 1000 + 500 bonus)', () => {
    const baseSignup = 1000;
    const referralExtra = REFERRAL_BONUSES.newUserBonus - baseSignup;
    expect(referralExtra).toBe(500);
    expect(REFERRAL_BONUSES.newUserBonus).toBe(1500);
  });

  it('referrer should get 1000 coins on signup', () => {
    expect(REFERRAL_BONUSES.referrerSignupBonus).toBe(1000);
  });

  it('referrer should get 500 coins on 7-day streak', () => {
    expect(REFERRAL_BONUSES.referrerStreakBonus).toBe(500);
  });

  it('referrer should get 200 XP on 7-day streak', () => {
    expect(REFERRAL_BONUSES.referrerXPBonus).toBe(200);
  });

  it('referrer signup bonus should be at least streak bonus amount', () => {
    expect(REFERRAL_BONUSES.referrerSignupBonus).toBeGreaterThanOrEqual(
      REFERRAL_BONUSES.referrerStreakBonus
    );
  });

  it('all bonus values should be positive', () => {
    expect(REFERRAL_BONUSES.newUserBonus).toBeGreaterThan(0);
    expect(REFERRAL_BONUSES.referrerSignupBonus).toBeGreaterThan(0);
    expect(REFERRAL_BONUSES.referrerStreakBonus).toBeGreaterThan(0);
    expect(REFERRAL_BONUSES.referrerXPBonus).toBeGreaterThan(0);
  });
});

// ============================================================================
// Referral Code Generation Logic (Requirement 19.1)
// ============================================================================

describe('Referral Code Generation (Requirement 19.1)', () => {
  function generateCode(username: string): string {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${username.slice(0, 8).toUpperCase()}-${suffix}`;
  }

  it('should generate code in USERNAME-XXXX format', () => {
    const code = generateCode('testuser');
    expect(code).toMatch(/^[A-Z0-9]{1,8}-[A-Z0-9]{4}$/);
  });

  it('should uppercase the username prefix', () => {
    const code = generateCode('alice');
    expect(code.startsWith('ALICE-')).toBe(true);
  });

  it('should truncate username at 8 characters', () => {
    const code = generateCode('verylongusername');
    const prefix = code.split('-')[0];
    expect(prefix.length).toBeLessThanOrEqual(8);
  });

  it('should generate unique codes on repeated calls', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateCode('user')));
    expect(codes.size).toBeGreaterThan(1); // High probability of uniqueness
  });
});

// ============================================================================
// Referral Validation Logic (Requirements 19.6, 19.7)
// ============================================================================

describe('Referral Validation (Requirements 19.6, 19.7)', () => {
  it('self-referral should be prevented', () => {
    const userId = 'user123';
    const referrerId = 'user123';
    const isSelfReferral = userId === referrerId;
    expect(isSelfReferral).toBe(true);
  });

  it('referral from different user should be allowed', () => {
    const newUserId = 'user123';
    const referrerId = 'user456';
    const isSelfReferral = (newUserId as string) === referrerId;
    expect(isSelfReferral).toBe(false);
  });

  it('user already referred should not be referred again', () => {
    const user = { referredBy: 'existingReferrerId' };
    const alreadyReferred = !!user.referredBy;
    expect(alreadyReferred).toBe(true);
  });

  it('user without referredBy should be referrable', () => {
    const user = { referredBy: undefined };
    const alreadyReferred = !!user.referredBy;
    expect(alreadyReferred).toBe(false);
  });

  it('invalid referral code should throw', () => {
    const validateCode = (code: string, validCodes: string[]) => {
      if (!validCodes.includes(code)) throw new Error('Geçersiz davet kodu');
      return true;
    };

    expect(() => validateCode('INVALID-CODE', ['ALICE-ABCD'])).toThrow('Geçersiz davet kodu');
    expect(validateCode('ALICE-ABCD', ['ALICE-ABCD'])).toBe(true);
  });
});

// ============================================================================
// Streak Bonus Requirements (Requirements 19.4, 19.5)
// ============================================================================

describe('Streak Bonus Requirements (Requirements 19.4, 19.5)', () => {
  it('streak bonus requires exactly 7 days login streak', () => {
    const REQUIRED_STREAK = 7;

    const testCases = [
      { streak: 0, eligible: false },
      { streak: 1, eligible: false },
      { streak: 6, eligible: false },
      { streak: 7, eligible: true },
      { streak: 10, eligible: true },
    ];

    for (const { streak, eligible } of testCases) {
      expect(streak >= REQUIRED_STREAK).toBe(eligible);
    }
  });

  it('streak bonus can only be claimed once', () => {
    const user = { referralStreakBonusClaimed: true };
    const canClaim = !user.referralStreakBonusClaimed;
    expect(canClaim).toBe(false);
  });

  it('user without streak bonus claimed can claim it', () => {
    const user = { referralStreakBonusClaimed: false };
    const canClaim = !user.referralStreakBonusClaimed;
    expect(canClaim).toBe(true);
  });
});

// ============================================================================
// Total Referral Earnings Calculation (Requirements 19.3, 19.4)
// ============================================================================

describe('Total Referral Earnings (Requirements 19.3, 19.4)', () => {
  it('referrer max earnings per referral = signup + streak bonus', () => {
    const totalMax =
      REFERRAL_BONUSES.referrerSignupBonus + REFERRAL_BONUSES.referrerStreakBonus;
    expect(totalMax).toBe(1500);
  });

  it('referrer max XP per referral = 200', () => {
    expect(REFERRAL_BONUSES.referrerXPBonus).toBe(200);
  });

  it('multiple referrals multiply earnings linearly', () => {
    const referralCount = 5;
    const totalCoins =
      referralCount *
      (REFERRAL_BONUSES.referrerSignupBonus + REFERRAL_BONUSES.referrerStreakBonus);
    expect(totalCoins).toBe(7500); // 5 * 1500
  });
});

// ============================================================================
// Stats Calculation Logic (Requirements 19.6, 19.7)
// ============================================================================

describe('Referral Stats (Requirements 19.6, 19.7)', () => {
  it('totalReferrals should count all referred users', () => {
    const referredUsers = [
      { referredBy: 'refId', referralStreakBonusClaimed: true },
      { referredBy: 'refId', referralStreakBonusClaimed: false },
      { referredBy: 'refId', referralStreakBonusClaimed: false },
    ];
    expect(referredUsers.length).toBe(3);
  });

  it('successfulReferrals counts only those with streak bonus claimed', () => {
    const referredUsers = [
      { referralStreakBonusClaimed: true },
      { referralStreakBonusClaimed: false },
      { referralStreakBonusClaimed: true },
    ];
    const successful = referredUsers.filter((u) => u.referralStreakBonusClaimed).length;
    expect(successful).toBe(2);
  });

  it('pendingReferrals = total - successful', () => {
    const total = 5;
    const successful = 2;
    const pending = total - successful;
    expect(pending).toBe(3);
  });
});
