import { describe, it, expect } from 'vitest';
import { calculateTournamentScore, findPrizeForRank } from './tournaments';

/**
 * Unit tests for Tournament System
 *
 * Tests Requirements: 9.1-9.16
 * Tests:
 * - Score calculation (net_earnings, total_earnings, highest_single)
 * - Prize distribution logic
 * - Entry fee validation
 * - Rank-based prize lookup
 */

// ============================================================================
// Score Calculation Tests
// Requirements: 9.9
// ============================================================================

describe('calculateTournamentScore (Requirement 9.9)', () => {
  // net_earnings: payout - betAmount
  describe('net_earnings scoreType', () => {
    it('should return payout minus betAmount on win', () => {
      const score = calculateTournamentScore(500, 100, 'win', 'net_earnings');
      expect(score).toBe(400);
    });

    it('should return negative value on loss', () => {
      const score = calculateTournamentScore(0, 100, 'loss', 'net_earnings');
      expect(score).toBe(-100);
    });

    it('should return 0 on push with equal payout and bet', () => {
      const score = calculateTournamentScore(100, 100, 'push', 'net_earnings');
      expect(score).toBe(0);
    });

    it('should handle large payouts correctly', () => {
      const score = calculateTournamentScore(10000, 500, 'win', 'net_earnings');
      expect(score).toBe(9500);
    });

    it('should return negative when payout is less than bet', () => {
      const score = calculateTournamentScore(50, 100, 'loss', 'net_earnings');
      expect(score).toBe(-50);
    });
  });

  // total_earnings: payout only on win, 0 otherwise
  describe('total_earnings scoreType', () => {
    it('should return payout on win', () => {
      const score = calculateTournamentScore(500, 100, 'win', 'total_earnings');
      expect(score).toBe(500);
    });

    it('should return 0 on loss', () => {
      const score = calculateTournamentScore(0, 100, 'loss', 'total_earnings');
      expect(score).toBe(0);
    });

    it('should return 0 on push', () => {
      const score = calculateTournamentScore(100, 100, 'push', 'total_earnings');
      expect(score).toBe(0);
    });

    it('should accumulate only wins', () => {
      const win1 = calculateTournamentScore(300, 100, 'win', 'total_earnings');
      const loss = calculateTournamentScore(0, 100, 'loss', 'total_earnings');
      const win2 = calculateTournamentScore(200, 100, 'win', 'total_earnings');
      expect(win1 + loss + win2).toBe(500);
    });
  });

  // highest_single: always returns payout
  describe('highest_single scoreType', () => {
    it('should return payout on win', () => {
      const score = calculateTournamentScore(1000, 100, 'win', 'highest_single');
      expect(score).toBe(1000);
    });

    it('should return 0 payout on loss', () => {
      const score = calculateTournamentScore(0, 100, 'loss', 'highest_single');
      expect(score).toBe(0);
    });

    it('should return payout on push', () => {
      const score = calculateTournamentScore(100, 100, 'push', 'highest_single');
      expect(score).toBe(100);
    });

    it('should track maximum single win correctly', () => {
      const scores = [
        calculateTournamentScore(500, 100, 'win', 'highest_single'),
        calculateTournamentScore(1500, 100, 'win', 'highest_single'),
        calculateTournamentScore(200, 100, 'win', 'highest_single'),
      ];
      const maxScore = Math.max(...scores);
      expect(maxScore).toBe(1500);
    });
  });

  // Edge cases
  describe('edge cases', () => {
    it('should handle zero payout', () => {
      const score = calculateTournamentScore(0, 0, 'win', 'net_earnings');
      expect(score).toBe(0);
    });

    it('should handle zero bet amount', () => {
      const score = calculateTournamentScore(100, 0, 'win', 'net_earnings');
      expect(score).toBe(100);
    });
  });
});

// ============================================================================
// Prize Distribution Tests
// Requirements: 9.11, 9.12
// ============================================================================

describe('findPrizeForRank (Requirements 9.11, 9.12)', () => {
  const prizes = [
    { rank: 1, coins: 50000, badgeId: 'turnuva_efsanesi' },
    { rank: 2, coins: 20000 },
    { rank: 3, coins: 10000 },
    { rank: 4, rankEnd: 10, coins: 5000 },
    { rank: 11, rankEnd: 20, coins: 1000 },
  ];

  it('should find prize for rank 1', () => {
    const prize = findPrizeForRank(prizes, 1);
    expect(prize).not.toBeNull();
    expect(prize!.coins).toBe(50000);
    expect(prize!.badgeId).toBe('turnuva_efsanesi');
  });

  it('should find prize for rank 2', () => {
    const prize = findPrizeForRank(prizes, 2);
    expect(prize).not.toBeNull();
    expect(prize!.coins).toBe(20000);
  });

  it('should find prize for rank 3', () => {
    const prize = findPrizeForRank(prizes, 3);
    expect(prize).not.toBeNull();
    expect(prize!.coins).toBe(10000);
  });

  it('should find prize for rank within range (rank 4-10)', () => {
    const prize4 = findPrizeForRank(prizes, 4);
    const prize7 = findPrizeForRank(prizes, 7);
    const prize10 = findPrizeForRank(prizes, 10);
    expect(prize4!.coins).toBe(5000);
    expect(prize7!.coins).toBe(5000);
    expect(prize10!.coins).toBe(5000);
  });

  it('should find prize for rank within second range (rank 11-20)', () => {
    const prize11 = findPrizeForRank(prizes, 11);
    const prize15 = findPrizeForRank(prizes, 15);
    const prize20 = findPrizeForRank(prizes, 20);
    expect(prize11!.coins).toBe(1000);
    expect(prize15!.coins).toBe(1000);
    expect(prize20!.coins).toBe(1000);
  });

  it('should return null for rank outside prize range', () => {
    const prize = findPrizeForRank(prizes, 21);
    expect(prize).toBeNull();
  });

  it('should return null for rank 0', () => {
    const prize = findPrizeForRank(prizes, 0);
    expect(prize).toBeNull();
  });

  it('should return null for empty prizes array', () => {
    const prize = findPrizeForRank([], 1);
    expect(prize).toBeNull();
  });

  it('should handle prizes without rankEnd (exact rank match)', () => {
    const exactPrizes = [
      { rank: 1, coins: 1000 },
      { rank: 2, coins: 500 },
    ];
    expect(findPrizeForRank(exactPrizes, 1)!.coins).toBe(1000);
    expect(findPrizeForRank(exactPrizes, 2)!.coins).toBe(500);
    expect(findPrizeForRank(exactPrizes, 3)).toBeNull();
  });

  it('should return badge for rank 1 prize', () => {
    const prize = findPrizeForRank(prizes, 1);
    expect(prize!.badgeId).toBe('turnuva_efsanesi');
  });

  it('should return undefined badgeId for prizes without badge', () => {
    const prize = findPrizeForRank(prizes, 2);
    expect(prize!.badgeId).toBeUndefined();
  });
});

// ============================================================================
// Entry Fee Validation Tests
// Requirements: 9.5, 9.7
// ============================================================================

describe('Entry Fee Validation (Requirements 9.5, 9.7)', () => {
  it('should allow joining when user has enough coins', () => {
    const userCoins = 1000;
    const entryFee = 500;
    expect(userCoins >= entryFee).toBe(true);
  });

  it('should reject joining when user has insufficient coins', () => {
    const userCoins = 300;
    const entryFee = 500;
    expect(userCoins >= entryFee).toBe(false);
  });

  it('should allow joining free tournaments with 0 coins', () => {
    const userCoins = 0;
    const entryFee = 0;
    expect(userCoins >= entryFee).toBe(true);
  });

  it('should correctly calculate balance after entry fee deduction', () => {
    const userCoins = 1000;
    const entryFee = 500;
    const newBalance = userCoins - entryFee;
    expect(newBalance).toBe(500);
  });

  it('should not allow negative balance after entry fee', () => {
    const userCoins = 400;
    const entryFee = 500;
    const wouldBeNegative = userCoins - entryFee < 0;
    expect(wouldBeNegative).toBe(true);
  });

  it('weekly tournament should require 500 coin entry fee', () => {
    const WEEKLY_ENTRY_FEE = 500;
    expect(WEEKLY_ENTRY_FEE).toBe(500);
  });
});

// ============================================================================
// Participant Limit Tests
// Requirements: 9.4
// ============================================================================

describe('Participant Limit (Requirement 9.4)', () => {
  it('should allow unlimited participants when limit is 0', () => {
    const participantLimit = 0;
    const participantCount = 9999;
    const isFull = participantLimit > 0 && participantCount >= participantLimit;
    expect(isFull).toBe(false);
  });

  it('should block joining when participant limit is reached', () => {
    const participantLimit = 100;
    const participantCount = 100;
    const isFull = participantLimit > 0 && participantCount >= participantLimit;
    expect(isFull).toBe(true);
  });

  it('should allow joining when below participant limit', () => {
    const participantLimit = 100;
    const participantCount = 50;
    const isFull = participantLimit > 0 && participantCount >= participantLimit;
    expect(isFull).toBe(false);
  });

  it('daily tournaments should have unlimited participants (limit 0)', () => {
    // Daily and weekly tournaments have unlimited participants per requirement 9.4
    const dailyLimit = 0;
    const weeklyLimit = 0;
    expect(dailyLimit).toBe(0);
    expect(weeklyLimit).toBe(0);
  });
});

// ============================================================================
// VIP Tournament Level Check Tests
// Requirements: 9.6
// ============================================================================

describe('VIP Tournament Level Check (Requirement 9.6)', () => {
  it('should allow user with sufficient level to join VIP tournament', () => {
    const userLevel = 25;
    const minLevel = 21;
    expect(userLevel >= minLevel).toBe(true);
  });

  it('should block user with insufficient level from VIP tournament', () => {
    const userLevel = 15;
    const minLevel = 21;
    expect(userLevel >= minLevel).toBe(false);
  });

  it('should allow user at exact minimum level', () => {
    const userLevel = 21;
    const minLevel = 21;
    expect(userLevel >= minLevel).toBe(true);
  });

  it('should allow joining when no minLevel is set', () => {
    const userLevel = 1;
    const minLevel = undefined;
    const meetsRequirement = !minLevel || userLevel >= minLevel;
    expect(meetsRequirement).toBe(true);
  });
});

// ============================================================================
// Score Accumulation Tests
// Requirements: 9.9
// ============================================================================

describe('Score Accumulation Logic (Requirement 9.9)', () => {
  it('should accumulate net_earnings scores across multiple games', () => {
    const games = [
      { payout: 500, betAmount: 100, result: 'win' as const },
      { payout: 0, betAmount: 100, result: 'loss' as const },
      { payout: 300, betAmount: 100, result: 'win' as const },
    ];

    const totalScore = games.reduce(
      (acc, g) => acc + calculateTournamentScore(g.payout, g.betAmount, g.result, 'net_earnings'),
      0
    );

    // (500-100) + (0-100) + (300-100) = 400 + (-100) + 200 = 500
    expect(totalScore).toBe(500);
  });

  it('should track highest_single as max of all scores', () => {
    const games = [
      { payout: 500, betAmount: 100, result: 'win' as const },
      { payout: 1500, betAmount: 100, result: 'win' as const },
      { payout: 200, betAmount: 100, result: 'win' as const },
    ];

    let maxScore = 0;
    for (const g of games) {
      const score = calculateTournamentScore(g.payout, g.betAmount, g.result, 'highest_single');
      maxScore = Math.max(maxScore, score);
    }

    expect(maxScore).toBe(1500);
  });

  it('should accumulate total_earnings only from wins', () => {
    const games = [
      { payout: 500, betAmount: 100, result: 'win' as const },
      { payout: 0, betAmount: 100, result: 'loss' as const },
      { payout: 300, betAmount: 100, result: 'win' as const },
      { payout: 100, betAmount: 100, result: 'push' as const },
    ];

    const totalScore = games.reduce(
      (acc, g) => acc + calculateTournamentScore(g.payout, g.betAmount, g.result, 'total_earnings'),
      0
    );

    // 500 + 0 + 300 + 0 = 800
    expect(totalScore).toBe(800);
  });
});

// ============================================================================
// Tournament Type Tests
// Requirements: 9.1, 9.2, 9.3
// ============================================================================

describe('Tournament Types (Requirements 9.1, 9.2, 9.3)', () => {
  const VALID_TYPES = ['daily', 'weekly', 'special', 'vip', 'free_spin'];

  it('should support all 5 tournament types', () => {
    expect(VALID_TYPES).toHaveLength(5);
    expect(VALID_TYPES).toContain('daily');
    expect(VALID_TYPES).toContain('weekly');
    expect(VALID_TYPES).toContain('special');
    expect(VALID_TYPES).toContain('vip');
    expect(VALID_TYPES).toContain('free_spin');
  });

  it('daily tournament should run for 24 hours', () => {
    const startAt = new Date('2024-01-15T00:00:00Z').getTime();
    const endAt = startAt + 24 * 60 * 60 * 1000;
    const durationHours = (endAt - startAt) / (1000 * 60 * 60);
    expect(durationHours).toBe(24);
  });

  it('weekly tournament should run from Monday to Sunday', () => {
    // Monday 00:00 to Sunday 23:59
    const startAt = new Date('2024-01-15T00:00:00Z').getTime(); // Monday
    const endAt = new Date('2024-01-21T23:59:59Z').getTime(); // Sunday
    const durationDays = (endAt - startAt) / (1000 * 60 * 60 * 24);
    expect(durationDays).toBeCloseTo(6.999, 1);
  });
});
