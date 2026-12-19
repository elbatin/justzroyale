import { describe, it, expect } from 'vitest';
import {
  ANTI_CHEAT_THRESHOLDS,
  isTooFast,
  hasUniformTiming,
  calculateWinRate,
  isSuspiciousWinRate,
  countConsecutiveWins,
  hasSuspiciousStreak,
  hasBotBetPattern,
  calculateRiskScore,
  getRiskLevel,
  isValidBlackjackOutcome,
} from './antiCheat';

/**
 * Unit tests for Anti-Cheat System
 *
 * Tests Requirements: 16.1-16.9
 */

// ============================================================================
// Action Timing (Requirements 16.4, 16.5)
// ============================================================================

describe('Action Timing Detection (Requirements 16.4, 16.5)', () => {
  it('should flag actions with avg interval < 300ms as too fast', () => {
    // 100ms apart = bot
    const timestamps = [1000, 1100, 1200, 1300, 1400];
    expect(isTooFast(timestamps)).toBe(true);
  });

  it('should allow normal human speed actions (500ms+)', () => {
    const timestamps = [0, 600, 1300, 2100, 3000];
    expect(isTooFast(timestamps)).toBe(false);
  });

  it('should return false for fewer than 2 timestamps', () => {
    expect(isTooFast([])).toBe(false);
    expect(isTooFast([1000])).toBe(false);
  });

  it('min human action interval should be 300ms', () => {
    expect(ANTI_CHEAT_THRESHOLDS.minHumanActionMs).toBe(300);
  });

  it('should detect uniform timing as bot pattern', () => {
    // Exact 500ms intervals = bot-like
    const timestamps = [0, 500, 1000, 1500, 2000, 2500, 3000];
    expect(hasUniformTiming(timestamps)).toBe(true);
  });

  it('should allow natural timing variance', () => {
    // Human-like variance
    const timestamps = [0, 800, 1900, 3100, 4400, 6000, 7800];
    expect(hasUniformTiming(timestamps)).toBe(false);
  });

  it('should return false for fewer than 5 timestamps', () => {
    expect(hasUniformTiming([0, 500, 1000])).toBe(false);
  });
});

// ============================================================================
// Win Rate Analysis (Requirements 16.1, 16.2)
// ============================================================================

describe('Win Rate Analysis (Requirements 16.1, 16.2)', () => {
  it('should calculate correct win rate', () => {
    const sessions = [
      { result: 'win' },
      { result: 'win' },
      { result: 'lose' },
      { result: 'win' },
    ];
    expect(calculateWinRate(sessions)).toBeCloseTo(0.75);
  });

  it('should count blackjack as a win', () => {
    const sessions = [{ result: 'blackjack' }, { result: 'lose' }];
    expect(calculateWinRate(sessions)).toBe(0.5);
  });

  it('should return 0 for empty sessions', () => {
    expect(calculateWinRate([])).toBe(0);
  });

  it('suspicious win rate threshold should be 85%', () => {
    expect(ANTI_CHEAT_THRESHOLDS.suspiciousWinRate).toBe(0.85);
  });

  it('should flag 85%+ win rate as suspicious (with enough sessions)', () => {
    const sessions = Array.from({ length: 20 }, (_, i) => ({
      result: i < 17 ? 'win' : 'lose', // 85% win rate
    }));
    expect(isSuspiciousWinRate(sessions)).toBe(true);
  });

  it('should NOT flag suspicious win rate with fewer than 20 sessions', () => {
    const sessions = Array.from({ length: 10 }, () => ({ result: 'win' }));
    expect(isSuspiciousWinRate(sessions)).toBe(false);
  });

  it('should NOT flag normal win rate (< 85%)', () => {
    const sessions = Array.from({ length: 20 }, (_, i) => ({
      result: i < 12 ? 'win' : 'lose', // 60% win rate
    }));
    expect(isSuspiciousWinRate(sessions)).toBe(false);
  });
});

// ============================================================================
// Consecutive Win Detection (Requirement 16.3)
// ============================================================================

describe('Consecutive Win Detection (Requirement 16.3)', () => {
  it('should count consecutive wins from the end', () => {
    const sessions = [
      { result: 'lose' },
      { result: 'win' },
      { result: 'win' },
      { result: 'win' },
    ];
    expect(countConsecutiveWins(sessions)).toBe(3);
  });

  it('should stop counting at first non-win', () => {
    const sessions = [
      { result: 'win' },
      { result: 'lose' },
      { result: 'win' },
      { result: 'win' },
    ];
    expect(countConsecutiveWins(sessions)).toBe(2);
  });

  it('should return 0 when last session is a loss', () => {
    const sessions = [{ result: 'win' }, { result: 'lose' }];
    expect(countConsecutiveWins(sessions)).toBe(0);
  });

  it('max consecutive wins threshold should be 15', () => {
    expect(ANTI_CHEAT_THRESHOLDS.maxConsecutiveWins).toBe(15);
  });

  it('should flag 15+ consecutive wins as suspicious', () => {
    const sessions = Array.from({ length: 20 }, () => ({ result: 'win' }));
    expect(hasSuspiciousStreak(sessions)).toBe(true);
  });

  it('should NOT flag fewer than 15 consecutive wins', () => {
    const sessions = Array.from({ length: 14 }, () => ({ result: 'win' }));
    expect(hasSuspiciousStreak(sessions)).toBe(false);
  });
});

// ============================================================================
// Bot Bet Pattern Detection (Requirement 16.5)
// ============================================================================

describe('Bot Bet Pattern (Requirement 16.5)', () => {
  it('should flag 50 identical consecutive bets as bot pattern', () => {
    const bets = Array.from({ length: 50 }, () => 100);
    expect(hasBotBetPattern(bets)).toBe(true);
  });

  it('should allow varied bet amounts', () => {
    const bets = [50, 100, 200, 50, 150, 100, 200, 75];
    expect(hasBotBetPattern(bets)).toBe(false);
  });

  it('should not flag fewer than 50 bets even if identical', () => {
    const bets = Array.from({ length: 49 }, () => 100);
    expect(hasBotBetPattern(bets)).toBe(false);
  });
});

// ============================================================================
// Risk Score Calculation (Requirements 16.6, 16.7)
// ============================================================================

describe('Risk Score (Requirements 16.6, 16.7)', () => {
  it('clean user should have low risk score', () => {
    const score = calculateRiskScore({
      winRate: 0.5,
      consecutiveWins: 3,
      hasUniformTiming: false,
      isTooFast: false,
      hasBotBetPattern: false,
    });
    expect(score).toBeLessThan(25);
    expect(getRiskLevel(score)).toBe('low');
  });

  it('suspicious user should have high risk score', () => {
    const score = calculateRiskScore({
      winRate: 0.9,
      consecutiveWins: 20,
      hasUniformTiming: true,
      isTooFast: true,
      hasBotBetPattern: true,
    });
    expect(score).toBeGreaterThanOrEqual(80);
    expect(getRiskLevel(score)).toBe('critical');
  });

  it('risk score should not exceed 100', () => {
    const score = calculateRiskScore({
      winRate: 1.0,
      consecutiveWins: 100,
      hasUniformTiming: true,
      isTooFast: true,
      hasBotBetPattern: true,
    });
    expect(score).toBeLessThanOrEqual(100);
  });

  it('risk level thresholds should be correct', () => {
    expect(getRiskLevel(10)).toBe('low');
    expect(getRiskLevel(30)).toBe('medium');
    expect(getRiskLevel(60)).toBe('high');
    expect(getRiskLevel(85)).toBe('critical');
  });
});

// ============================================================================
// Blackjack Outcome Validation (Requirement 16.8)
// ============================================================================

describe('Blackjack Outcome Validation (Requirement 16.8)', () => {
  it('should validate a win when player > dealer', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 20, dealerTotal: 17, result: 'win',
    })).toBe(true);
  });

  it('should invalidate win when player < dealer', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 15, dealerTotal: 18, result: 'win',
    })).toBe(false);
  });

  it('should validate push when totals are equal', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 18, dealerTotal: 18, result: 'push',
    })).toBe(true);
  });

  it('should invalidate push when totals differ', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 18, dealerTotal: 17, result: 'push',
    })).toBe(false);
  });

  it('should validate blackjack when player total is 21', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 21, dealerTotal: 15, result: 'blackjack',
    })).toBe(true);
  });

  it('should invalidate blackjack when player total is not 21', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 20, dealerTotal: 15, result: 'blackjack',
    })).toBe(false);
  });

  it('should validate bust when player total > 21', () => {
    expect(isValidBlackjackOutcome({
      playerTotal: 25, dealerTotal: 17, result: 'bust',
    })).toBe(true);
  });
});
