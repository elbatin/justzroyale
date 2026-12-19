/**
 * Anti-Cheat and Bot Detection System
 *
 * Pure functions for detecting suspicious behavior, bot patterns,
 * and impossible game outcomes.
 *
 * Requirements: 16.1-16.9
 */

/**
 * Anti-cheat thresholds (Requirements 16.1-16.9)
 */
export const ANTI_CHEAT_THRESHOLDS = {
  // Suspiciously fast action timing (ms)
  minHumanActionMs: 300,
  // Unusually high win rate over sessions
  suspiciousWinRate: 0.85,        // 85% win rate is suspicious
  // Max consecutive wins before flagging
  maxConsecutiveWins: 15,
  // Minimum sessions before win rate analysis
  minSessionsForAnalysis: 20,
  // Max slot jackpots per 24 hours
  maxJackpotsPerDay: 3,
  // Max same bet amount repetition (bot pattern)
  maxSameBetRepetition: 50,
  // Max actions per minute (bot pattern)
  maxActionsPerMinute: 60,
} as const;

/**
 * Detect if action timing is suspiciously fast (bot pattern)
 *
 * Requirements: 16.4, 16.5
 */
export function isTooFast(actionTimestamps: number[]): boolean {
  if (actionTimestamps.length < 2) return false;

  const intervals = actionTimestamps
    .slice(1)
    .map((t, i) => t - actionTimestamps[i]);

  const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  return avgInterval < ANTI_CHEAT_THRESHOLDS.minHumanActionMs;
}

/**
 * Detect suspiciously uniform timing (bot pattern — too consistent)
 *
 * Requirements: 16.4, 16.5
 */
export function hasUniformTiming(actionTimestamps: number[]): boolean {
  if (actionTimestamps.length < 5) return false;

  const intervals = actionTimestamps
    .slice(1)
    .map((t, i) => t - actionTimestamps[i]);

  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance =
    intervals.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);

  // If standard deviation is extremely low (< 50ms), likely a bot
  return stdDev < 50 && avg < 2000;
}

/**
 * Calculate win rate from game session results
 *
 * Requirements: 16.1, 16.2
 */
export function calculateWinRate(sessions: Array<{ result: string }>): number {
  if (sessions.length === 0) return 0;
  const wins = sessions.filter(
    (s) => s.result === 'win' || s.result === 'blackjack'
  ).length;
  return wins / sessions.length;
}

/**
 * Check if win rate is suspiciously high
 *
 * Requirements: 16.1, 16.2
 */
export function isSuspiciousWinRate(
  sessions: Array<{ result: string }>
): boolean {
  if (sessions.length < ANTI_CHEAT_THRESHOLDS.minSessionsForAnalysis) return false;
  return calculateWinRate(sessions) >= ANTI_CHEAT_THRESHOLDS.suspiciousWinRate;
}

/**
 * Count consecutive wins from the end of session list
 *
 * Requirements: 16.3
 */
export function countConsecutiveWins(sessions: Array<{ result: string }>): number {
  let count = 0;
  for (let i = sessions.length - 1; i >= 0; i--) {
    const result = sessions[i].result;
    if (result === 'win' || result === 'blackjack') {
      count++;
    } else {
      break;
    }
  }
  return count;
}

/**
 * Check if consecutive wins exceed threshold
 *
 * Requirements: 16.3
 */
export function hasSuspiciousStreak(sessions: Array<{ result: string }>): boolean {
  return countConsecutiveWins(sessions) >= ANTI_CHEAT_THRESHOLDS.maxConsecutiveWins;
}

/**
 * Detect bot-like bet repetition pattern
 *
 * Requirements: 16.5
 */
export function hasBotBetPattern(bets: number[]): boolean {
  if (bets.length < ANTI_CHEAT_THRESHOLDS.maxSameBetRepetition) return false;

  const lastN = bets.slice(-ANTI_CHEAT_THRESHOLDS.maxSameBetRepetition);
  const uniqueBets = new Set(lastN);
  // If only 1 unique bet amount in last 50 bets, likely a bot
  return uniqueBets.size === 1;
}

/**
 * Calculate risk score (0-100) for a user
 *
 * Requirements: 16.6, 16.7
 */
export function calculateRiskScore(params: {
  winRate: number;
  consecutiveWins: number;
  hasUniformTiming: boolean;
  isTooFast: boolean;
  hasBotBetPattern: boolean;
}): number {
  let score = 0;

  if (params.winRate >= ANTI_CHEAT_THRESHOLDS.suspiciousWinRate) {
    score += 35;
  } else if (params.winRate >= 0.7) {
    score += 15;
  }

  if (params.consecutiveWins >= ANTI_CHEAT_THRESHOLDS.maxConsecutiveWins) {
    score += 25;
  } else if (params.consecutiveWins >= 10) {
    score += 10;
  }

  if (params.hasUniformTiming) score += 20;
  if (params.isTooFast) score += 15;
  if (params.hasBotBetPattern) score += 30;

  return Math.min(100, score);
}

/**
 * Get risk level from score
 *
 * Requirements: 16.6, 16.7
 */
export function getRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
  if (score >= 80) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

/**
 * Validate that a blackjack outcome is mathematically possible
 *
 * Requirements: 16.8
 */
export function isValidBlackjackOutcome(params: {
  playerTotal: number;
  dealerTotal: number;
  result: 'win' | 'lose' | 'push' | 'blackjack' | 'bust';
}): boolean {
  const { playerTotal, dealerTotal, result } = params;

  // Basic validity checks
  if (playerTotal < 2 || playerTotal > 21 || dealerTotal < 2 || dealerTotal > 21) {
    // Note: busts can have totals > 21 but we track final valid totals
    if (result === 'bust' && playerTotal > 21) return true;
    return false;
  }

  switch (result) {
    case 'blackjack':
      return playerTotal === 21;
    case 'push':
      return playerTotal === dealerTotal;
    case 'win':
      return playerTotal > dealerTotal || dealerTotal > 21;
    case 'lose':
      return playerTotal < dealerTotal || playerTotal > 21;
    case 'bust':
      return playerTotal > 21;
    default:
      return false;
  }
}
