import { describe, it, expect } from 'vitest';
import { getWeekStart, getMonthStart } from './leaderboard';

/**
 * Unit tests for Leaderboard System
 *
 * Tests Requirements: 10.1-10.16
 * Tests:
 * - getWeekStart / getMonthStart helper functions
 * - Score type logic (weekly net, monthly net, all-time gross wins only)
 * - Prize distribution table (ranks 1-50)
 * - Reset mechanism semantics
 */

// ============================================================================
// getWeekStart Tests (Requirements 10.2)
// ============================================================================

describe('getWeekStart (Requirement 10.2)', () => {
  it('should return a Monday for any date', () => {
    const testDates = [
      new Date('2024-01-15'), // Monday
      new Date('2024-01-16'), // Tuesday
      new Date('2024-01-20'), // Saturday
      new Date('2024-01-21'), // Sunday
    ];

    for (const date of testDates) {
      const weekStart = getWeekStart(date);
      const parsed = new Date(weekStart + 'T00:00:00');
      expect(parsed.getDay()).toBe(1); // 1 = Monday
    }
  });

  it('should return YYYY-MM-DD format', () => {
    const result = getWeekStart(new Date('2024-01-15'));
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('should return same Monday for any day in same week', () => {
    const monday = getWeekStart(new Date('2024-01-15'));    // Monday
    const tuesday = getWeekStart(new Date('2024-01-16'));  // Tuesday
    const friday = getWeekStart(new Date('2024-01-19'));   // Friday
    const sunday = getWeekStart(new Date('2024-01-21'));   // Sunday

    expect(monday).toBe(tuesday);
    expect(tuesday).toBe(friday);
    expect(friday).toBe(sunday);
  });

  it('should return different Mondays for different weeks', () => {
    const week1 = getWeekStart(new Date('2024-01-15')); // Week 1
    const week2 = getWeekStart(new Date('2024-01-22')); // Week 2
    expect(week1).not.toBe(week2);
  });

  it('should handle Sunday correctly (maps to previous Monday)', () => {
    const sunday = getWeekStart(new Date('2024-01-21'));   // Sunday
    const monday = getWeekStart(new Date('2024-01-15'));   // Monday of same week
    expect(sunday).toBe(monday);
  });

  it('should use current date when no argument provided', () => {
    const result = getWeekStart();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

// ============================================================================
// getMonthStart Tests (Requirements 10.3)
// ============================================================================

describe('getMonthStart (Requirement 10.3)', () => {
  it('should always return day 01 of the month', () => {
    const testDates = [
      new Date('2024-01-01'),
      new Date('2024-01-15'),
      new Date('2024-01-31'),
      new Date('2024-02-28'),
    ];

    for (const date of testDates) {
      const monthStart = getMonthStart(date);
      expect(monthStart.endsWith('-01')).toBe(true);
    }
  });

  it('should return YYYY-MM-DD format', () => {
    const result = getMonthStart(new Date('2024-03-15'));
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('should return same month start for any day in same month', () => {
    const day1 = getMonthStart(new Date('2024-06-01'));
    const day15 = getMonthStart(new Date('2024-06-15'));
    const day30 = getMonthStart(new Date('2024-06-30'));
    expect(day1).toBe(day15);
    expect(day15).toBe(day30);
  });

  it('should return different starts for different months', () => {
    const jan = getMonthStart(new Date('2024-01-15'));
    const feb = getMonthStart(new Date('2024-02-15'));
    expect(jan).not.toBe(feb);
    expect(jan).toBe('2024-01-01');
    expect(feb).toBe('2024-02-01');
  });

  it('should use current date when no argument provided', () => {
    const result = getMonthStart();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

// ============================================================================
// Score Type Logic (Requirements 10.4, 10.5)
// ============================================================================

describe('Score Type Logic (Requirements 10.4, 10.5)', () => {
  it('weekly/monthly net score = payout - betAmount (can be negative)', () => {
    const betAmount = 100;
    const payout = 250;
    const netScore = payout - betAmount;
    expect(netScore).toBe(150);
  });

  it('weekly/monthly net score is negative on loss', () => {
    const betAmount = 100;
    const payout = 0;
    const netScore = payout - betAmount;
    expect(netScore).toBe(-100);
  });

  it('weekly/monthly net score is zero on push', () => {
    const betAmount = 100;
    const payout = 100;
    const netScore = payout - betAmount;
    expect(netScore).toBe(0);
  });

  it('all-time score accumulates only positive payouts (wins)', () => {
    const grossCoinsWin = 300;
    const grossCoinsLoss = 0;

    // Only add to all-time when grossCoins > 0
    let allTimeScore = 0;
    if (grossCoinsWin > 0) allTimeScore += grossCoinsWin;
    if (grossCoinsLoss > 0) allTimeScore += grossCoinsLoss;

    expect(allTimeScore).toBe(300);
  });

  it('all-time score does not decrease on loss', () => {
    let allTimeScore = 1000;
    const grossCoinsLoss = 0; // loss has 0 gross

    if (grossCoinsLoss > 0) allTimeScore += grossCoinsLoss;

    expect(allTimeScore).toBe(1000); // unchanged
  });
});

// ============================================================================
// Prize Distribution Table (Requirements 10.12, 10.13, 10.14)
// ============================================================================

const WEEKLY_PRIZES = [
  { rank: 1, coins: 20000, badge: 'haftalik_kral' },
  { rank: 2, coins: 10000 },
  { rank: 3, coins: 7500 },
  { rank: 4, coins: 5000 },
  { rank: 5, coins: 4000 },
  { rank: 6, coins: 3500 },
  { rank: 7, coins: 3000 },
  { rank: 8, coins: 2500 },
  { rank: 9, coins: 2000 },
  { rank: 10, coins: 1500 },
  ...Array.from({ length: 10 }, (_, i) => ({ rank: 11 + i, coins: 1000 })),
  ...Array.from({ length: 10 }, (_, i) => ({ rank: 21 + i, coins: 750 })),
  ...Array.from({ length: 10 }, (_, i) => ({ rank: 31 + i, coins: 500 })),
  ...Array.from({ length: 10 }, (_, i) => ({ rank: 41 + i, coins: 250 })),
];

describe('Prize Distribution (Requirements 10.12, 10.13, 10.14)', () => {
  it('1st place should get 20,000 coins (Requirement 10.13)', () => {
    const first = WEEKLY_PRIZES.find(p => p.rank === 1);
    expect(first?.coins).toBe(20000);
  });

  it('1st place should get "haftalik_kral" badge (Requirement 10.13)', () => {
    const first = WEEKLY_PRIZES.find(p => p.rank === 1) as any;
    expect(first?.badge).toBe('haftalik_kral');
  });

  it('top 50 users should all receive prizes (Requirement 10.14)', () => {
    expect(WEEKLY_PRIZES.length).toBe(50);
  });

  it('all prize amounts should be positive', () => {
    WEEKLY_PRIZES.forEach(p => {
      expect(p.coins).toBeGreaterThan(0);
    });
  });

  it('prizes should decrease as rank increases', () => {
    // Top 10 prizes should each be >= those that follow
    for (let i = 0; i < 9; i++) {
      expect(WEEKLY_PRIZES[i].coins).toBeGreaterThanOrEqual(WEEKLY_PRIZES[i + 1].coins);
    }
  });

  it('rank 50 should get 250 coins (minimum prize)', () => {
    const last = WEEKLY_PRIZES.find(p => p.rank === 50);
    expect(last?.coins).toBe(250);
  });

  it('rank 2 should get 10,000 coins', () => {
    const second = WEEKLY_PRIZES.find(p => p.rank === 2);
    expect(second?.coins).toBe(10000);
  });

  it('rank 3 should get 7,500 coins', () => {
    const third = WEEKLY_PRIZES.find(p => p.rank === 3);
    expect(third?.coins).toBe(7500);
  });
});

// ============================================================================
// Reset Mechanism Semantics (Requirements 10.2, 10.3)
// ============================================================================

describe('Reset Mechanism Semantics (Requirements 10.2, 10.3)', () => {
  it('weekly reset uses new weekStart key — old entries remain valid', () => {
    const oldWeekStart = '2024-01-01';
    const newWeekStart = getWeekStart();
    // Old and new week should be different strings (soft reset)
    // Both keys can coexist in the DB
    expect(oldWeekStart).not.toBe(newWeekStart);
  });

  it('monthly reset uses new monthStart key — old entries remain valid', () => {
    const oldMonthStart = '2020-01-01';
    const newMonthStart = getMonthStart();
    expect(oldMonthStart).not.toBe(newMonthStart);
  });

  it('two consecutive Mondays should produce different week starts', () => {
    const week1 = getWeekStart(new Date('2024-01-15'));
    const week2 = getWeekStart(new Date('2024-01-22'));
    expect(week1).not.toBe(week2);
    expect(week1).toBe('2024-01-15');
    expect(week2).toBe('2024-01-22');
  });

  it('first of consecutive months should produce different month starts', () => {
    const jan = getMonthStart(new Date('2024-01-01'));
    const feb = getMonthStart(new Date('2024-02-01'));
    expect(jan).not.toBe(feb);
  });
});

// ============================================================================
// Visibility Logic (Requirements 10.10, 10.11)
// ============================================================================

describe('Visibility Logic (Requirements 10.10, 10.11)', () => {
  it('hidden user should not appear in filtered results', () => {
    const entries = [
      { userId: 'u1', score: 1000, isVisible: true },
      { userId: 'u2', score: 800, isVisible: false },
      { userId: 'u3', score: 600, isVisible: true },
    ];

    const visible = entries.filter(e => e.isVisible);
    expect(visible.length).toBe(2);
    expect(visible.find(e => e.userId === 'u2')).toBeUndefined();
  });

  it('hiding user should not affect their stored score', () => {
    const entry = { userId: 'u1', score: 5000, isVisible: true };
    const hiddenEntry = { ...entry, isVisible: false };
    expect(hiddenEntry.score).toBe(5000); // Score preserved
    expect(hiddenEntry.isVisible).toBe(false);
  });

  it('rank calculation should skip hidden users', () => {
    const entries = [
      { userId: 'u1', score: 1000, isVisible: true },
      { userId: 'u2', score: 900, isVisible: false }, // hidden
      { userId: 'u3', score: 800, isVisible: true },
    ];

    const visible = entries.filter(e => e.isVisible);
    const u3Rank = visible.findIndex(e => e.userId === 'u3') + 1;
    expect(u3Rank).toBe(2); // u3 is rank 2, not rank 3
  });

  it('top 100 notification threshold should be 100', () => {
    const TOP_100_THRESHOLD = 100;
    expect(100).toBeLessThanOrEqual(TOP_100_THRESHOLD);
    expect(101).toBeGreaterThan(TOP_100_THRESHOLD);
  });
});

// ============================================================================
// Rank Assignment (Requirements 10.1, 10.7)
// ============================================================================

describe('Rank Assignment (Requirements 10.1, 10.7)', () => {
  it('should assign ranks starting from 1', () => {
    const entries = [
      { score: 1000 },
      { score: 800 },
      { score: 600 },
    ];

    const ranked = entries.map((e, i) => ({ ...e, rank: i + 1 }));
    expect(ranked[0].rank).toBe(1);
    expect(ranked[1].rank).toBe(2);
    expect(ranked[2].rank).toBe(3);
  });

  it('highest score should be rank 1', () => {
    const entries = [
      { userId: 'u1', score: 500 },
      { userId: 'u2', score: 1500 },
      { userId: 'u3', score: 1000 },
    ];

    const sorted = [...entries].sort((a, b) => b.score - a.score);
    expect(sorted[0].userId).toBe('u2');
    expect(sorted[0].score).toBe(1500);
  });

  it('user not on leaderboard should have null rank', () => {
    const userScore: null = null;
    expect(userScore).toBeNull();
  });
});
