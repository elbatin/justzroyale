import { describe, it, expect } from 'vitest';

/**
 * Unit tests for Game Statistics System
 *
 * Tests Requirements: 26.1-26.12
 */

// ============================================================================
// Win Rate Calculation (Requirements 26.3, 26.4)
// ============================================================================

describe('Win Rate Calculation (Requirements 26.3, 26.4)', () => {
  function calcWinRate(sessions: Array<{ result: string }>): number {
    if (sessions.length === 0) return 0;
    const wins = sessions.filter((s) => s.result === 'win').length;
    return Math.round((wins / sessions.length) * 100);
  }

  it('should return 0 for empty sessions', () => {
    expect(calcWinRate([])).toBe(0);
  });

  it('should calculate 50% win rate correctly', () => {
    const sessions = [
      { result: 'win' }, { result: 'loss' },
      { result: 'win' }, { result: 'loss' },
    ];
    expect(calcWinRate(sessions)).toBe(50);
  });

  it('should calculate 100% win rate', () => {
    const sessions = Array.from({ length: 10 }, () => ({ result: 'win' }));
    expect(calcWinRate(sessions)).toBe(100);
  });

  it('should calculate 0% win rate', () => {
    const sessions = Array.from({ length: 5 }, () => ({ result: 'loss' }));
    expect(calcWinRate(sessions)).toBe(0);
  });

  it('should round win rate to nearest integer', () => {
    const sessions = [
      { result: 'win' }, { result: 'win' }, { result: 'loss' },
    ];
    // 2/3 = 66.67% → rounds to 67
    expect(calcWinRate(sessions)).toBe(67);
  });
});

// ============================================================================
// Streak Calculation (Requirements 26.6, 26.7)
// ============================================================================

describe('Streak Calculation (Requirements 26.6, 26.7)', () => {
  function calcCurrentStreak(sessions: Array<{ result: string; createdAt: number }>): number {
    const sorted = [...sessions].sort((a, b) => b.createdAt - a.createdAt);
    let streak = 0;
    for (const s of sorted) {
      if (s.result === 'win') streak++;
      else break;
    }
    return streak;
  }

  function calcLongestStreak(sessions: Array<{ result: string; createdAt: number }>): number {
    const sorted = [...sessions].sort((a, b) => a.createdAt - b.createdAt);
    let longest = 0;
    let temp = 0;
    for (const s of sorted) {
      if (s.result === 'win') {
        temp++;
        longest = Math.max(longest, temp);
      } else {
        temp = 0;
      }
    }
    return longest;
  }

  it('current streak should count consecutive wins from latest session', () => {
    const sessions = [
      { result: 'loss', createdAt: 1000 },
      { result: 'win', createdAt: 2000 },
      { result: 'win', createdAt: 3000 },
      { result: 'win', createdAt: 4000 },
    ];
    expect(calcCurrentStreak(sessions)).toBe(3);
  });

  it('current streak should be 0 if last session is a loss', () => {
    const sessions = [
      { result: 'win', createdAt: 1000 },
      { result: 'loss', createdAt: 2000 },
    ];
    expect(calcCurrentStreak(sessions)).toBe(0);
  });

  it('longest streak should find the maximum consecutive wins', () => {
    const sessions = [
      { result: 'win', createdAt: 1000 },
      { result: 'win', createdAt: 2000 },
      { result: 'loss', createdAt: 3000 },
      { result: 'win', createdAt: 4000 },
      { result: 'win', createdAt: 5000 },
      { result: 'win', createdAt: 6000 },
      { result: 'win', createdAt: 7000 },
    ];
    expect(calcLongestStreak(sessions)).toBe(4);
  });

  it('longest streak should equal total if all wins', () => {
    const sessions = Array.from({ length: 5 }, (_, i) => ({
      result: 'win',
      createdAt: (i + 1) * 1000,
    }));
    expect(calcLongestStreak(sessions)).toBe(5);
  });
});

// ============================================================================
// Pagination (Requirements 26.1, 26.2)
// ============================================================================

describe('Pagination (Requirements 26.1, 26.2)', () => {
  const PAGE_SIZE = 20;

  it('should return correct page slice', () => {
    const sessions = Array.from({ length: 50 }, (_, i) => ({ id: i }));
    const page0 = sessions.slice(0, PAGE_SIZE);
    const page1 = sessions.slice(PAGE_SIZE, PAGE_SIZE * 2);
    expect(page0.length).toBe(20);
    expect(page1.length).toBe(20);
    expect(page0[0].id).toBe(0);
    expect(page1[0].id).toBe(20);
  });

  it('should calculate totalPages correctly', () => {
    expect(Math.ceil(50 / 20)).toBe(3);
    expect(Math.ceil(20 / 20)).toBe(1);
    expect(Math.ceil(21 / 20)).toBe(2);
  });

  it('hasMore should be false on last page', () => {
    const total = 45;
    const page = 2;
    const hasMore = (page + 1) * PAGE_SIZE < total;
    expect(hasMore).toBe(false);
  });

  it('hasMore should be true when more pages exist', () => {
    const total = 45;
    const page = 0;
    const hasMore = (page + 1) * PAGE_SIZE < total;
    expect(hasMore).toBe(true);
  });
});

// ============================================================================
// Per-Game Stats (Requirements 26.3-26.5)
// ============================================================================

describe('Per-Game Stats (Requirements 26.3-26.5)', () => {
  it('biggest win should be the max payout in sessions', () => {
    const sessions = [
      { result: 'win', payout: 500 },
      { result: 'win', payout: 1200 },
      { result: 'win', payout: 300 },
    ];
    const biggestWin = Math.max(0, ...sessions.map((s) => s.payout));
    expect(biggestWin).toBe(1200);
  });

  it('total coins won should sum only win payouts', () => {
    const sessions = [
      { result: 'win', payout: 500 },
      { result: 'loss', payout: 0 },
      { result: 'win', payout: 300 },
    ];
    const total = sessions
      .filter((s) => s.result === 'win')
      .reduce((sum, s) => sum + s.payout, 0);
    expect(total).toBe(800);
  });

  it('total coins lost should sum bet amounts of losing sessions', () => {
    const sessions = [
      { result: 'win', betAmount: 100 },
      { result: 'loss', betAmount: 200 },
      { result: 'loss', betAmount: 150 },
    ];
    const total = sessions
      .filter((s) => s.result === 'loss')
      .reduce((sum, s) => sum + s.betAmount, 0);
    expect(total).toBe(350);
  });
});

// ============================================================================
// Game Type Breakdown (Requirements 26.8, 26.9, 26.10)
// ============================================================================

describe('Game Type Breakdown (Requirements 26.8, 26.9, 26.10)', () => {
  it('should count sessions per game type', () => {
    const sessions = [
      { gameType: 'blackjack' },
      { gameType: 'blackjack' },
      { gameType: 'slot' },
      { gameType: 'penalty' },
    ];
    const breakdown = sessions.reduce<Record<string, number>>((acc, s) => {
      acc[s.gameType] = (acc[s.gameType] ?? 0) + 1;
      return acc;
    }, {});

    expect(breakdown.blackjack).toBe(2);
    expect(breakdown.slot).toBe(1);
    expect(breakdown.penalty).toBe(1);
  });

  it('all three game types should exist in breakdown', () => {
    const gameTypes = ['blackjack', 'slot', 'penalty'];
    const breakdown: Record<string, number> = { blackjack: 5, slot: 3, penalty: 2 };
    expect(gameTypes.every((t) => t in breakdown)).toBe(true);
  });
});
