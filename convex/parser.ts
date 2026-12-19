/**
 * Parser and Pretty Printer
 *
 * Serialization/deserialization and formatting for game results.
 *
 * Requirements: 29.1-29.8, 30.1-30.9
 */

// ============================================================================
// Slot Parser (Requirements 29.1-29.8)
// ============================================================================

export interface SlotResult {
  reels: string[][];
  winningLines: number[];
  totalWin: number;
}

const VALID_SLOT_SYMBOLS = ['🍒', '🍋', '🍇', '⭐', '🔔', '💎', '7️⃣', '🃏'];
const MAX_WINNING_LINE_INDEX = 19;

/**
 * Validate slot result data
 */
export function validateSlotResult(result: SlotResult): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!result.reels || result.reels.length !== 3) {
    errors.push('Reels must be an array of exactly 3 reels');
  } else {
    for (let i = 0; i < result.reels.length; i++) {
      const reel = result.reels[i];
      if (!Array.isArray(reel) || reel.length !== 3) {
        errors.push(`Reel ${i} must have exactly 3 symbols`);
      } else {
        for (const symbol of reel) {
          if (!VALID_SLOT_SYMBOLS.includes(symbol)) {
            errors.push(`Invalid symbol: ${symbol}`);
          }
        }
      }
    }
  }

  if (result.winningLines) {
    for (const line of result.winningLines) {
      if (line < 0 || line > MAX_WINNING_LINE_INDEX) {
        errors.push(`Invalid winning line index: ${line} (must be 0-${MAX_WINNING_LINE_INDEX})`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Serialize slot result to JSON string
 */
export function serializeSlotResult(result: SlotResult): string {
  return JSON.stringify(result);
}

/**
 * Parse slot result from JSON string
 */
export function parseSlotResult(serialized: string): SlotResult {
  try {
    const parsed = JSON.parse(serialized);
    if (!parsed.reels || !Array.isArray(parsed.reels)) {
      throw new Error('Invalid slot result format');
    }
    return parsed as SlotResult;
  } catch {
    throw new Error('Failed to parse slot result');
  }
}

/**
 * Format slot result for human-readable display
 */
export function formatSlotResult(result: SlotResult): string {
  const reelDisplay = result.reels
    .map((reel) => reel.join('|'))
    .join(' - ');

  const lines =
    result.winningLines.length > 0
      ? `Kazanan satırlar: ${result.winningLines.join(', ')}`
      : 'Kazanan yok';

  return `${reelDisplay} | ${lines} | Kazanç: ${result.totalWin} coin`;
}

// ============================================================================
// Blackjack Parser (Requirements 30.1-30.9)
// ============================================================================

export interface BlackjackCard {
  suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
  value: '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';
}

export interface BlackjackHand {
  cards: BlackjackCard[];
  total: number;
  isSoft: boolean;
}

const VALID_SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
const VALID_VALUES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;

const SUIT_SYMBOLS: Record<string, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

/**
 * Get numeric card value for total calculation
 */
export function getCardValue(value: BlackjackCard['value']): number {
  if (['J', 'Q', 'K'].includes(value)) return 10;
  if (value === 'A') return 11;
  return parseInt(value, 10);
}

/**
 * Calculate blackjack hand total
 */
export function calculateHandTotal(cards: BlackjackCard[]): { total: number; isSoft: boolean } {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    if (card.value === 'A') {
      total += 11;
      aces++;
    } else {
      total += getCardValue(card.value);
    }
  }

  let isSoft = aces > 0;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
    if (aces === 0) isSoft = false;
  }

  return { total, isSoft };
}

/**
 * Validate a blackjack hand
 */
export function validateBlackjackHand(hand: BlackjackHand): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const card of hand.cards) {
    if (!VALID_SUITS.includes(card.suit as any)) {
      errors.push(`Invalid suit: ${card.suit}`);
    }
    if (!VALID_VALUES.includes(card.value as any)) {
      errors.push(`Invalid value: ${card.value}`);
    }
  }

  const { total, isSoft } = calculateHandTotal(hand.cards);
  if (total !== hand.total) {
    errors.push(`Hand total mismatch: declared ${hand.total}, calculated ${total}`);
  }
  if (isSoft !== hand.isSoft) {
    errors.push(`isSoft mismatch: declared ${hand.isSoft}, calculated ${isSoft}`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Serialize blackjack hand to JSON string
 */
export function serializeBlackjackHand(hand: BlackjackHand): string {
  return JSON.stringify(hand);
}

/**
 * Parse blackjack hand from JSON string
 */
export function parseBlackjackHand(serialized: string): BlackjackHand {
  try {
    const parsed = JSON.parse(serialized);
    if (!parsed.cards || !Array.isArray(parsed.cards)) {
      throw new Error('Invalid blackjack hand format');
    }
    return parsed as BlackjackHand;
  } catch {
    throw new Error('Failed to parse blackjack hand');
  }
}

/**
 * Format blackjack hand for human-readable display
 */
export function formatBlackjackHand(hand: BlackjackHand): string {
  const cardStr = hand.cards
    .map((c) => `${c.value}${SUIT_SYMBOLS[c.suit] ?? c.suit}`)
    .join(' ');
  return `${cardStr} (${hand.isSoft ? 'Soft ' : ''}${hand.total})`;
}
