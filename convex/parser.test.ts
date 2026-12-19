import { describe, it, expect } from 'vitest';
import {
  validateSlotResult,
  serializeSlotResult,
  parseSlotResult,
  formatSlotResult,
  validateBlackjackHand,
  serializeBlackjackHand,
  parseBlackjackHand,
  formatBlackjackHand,
  calculateHandTotal,
  getCardValue,
  type SlotResult,
  type BlackjackHand,
  type BlackjackCard,
} from './parser';

/**
 * Unit tests for Parser and Pretty Printer
 *
 * Tests Requirements: 29.1-29.8, 30.1-30.9
 */

// ============================================================================
// Slot Serialization Round-Trip (Requirements 29.5, 29.6)
// ============================================================================

describe('Slot Serialization Round-Trip (Requirements 29.5, 29.6)', () => {
  const validSlot: SlotResult = {
    reels: [
      ['🍒', '🍋', '🍇'],
      ['⭐', '🔔', '💎'],
      ['7️⃣', '🃏', '🍒'],
    ],
    winningLines: [0, 4],
    totalWin: 500,
  };

  it('should serialize and parse back to original', () => {
    const serialized = serializeSlotResult(validSlot);
    const parsed = parseSlotResult(serialized);
    expect(parsed.reels).toEqual(validSlot.reels);
    expect(parsed.winningLines).toEqual(validSlot.winningLines);
    expect(parsed.totalWin).toBe(validSlot.totalWin);
  });

  it('should serialize to valid JSON', () => {
    const serialized = serializeSlotResult(validSlot);
    expect(() => JSON.parse(serialized)).not.toThrow();
  });

  it('should throw on invalid JSON input', () => {
    expect(() => parseSlotResult('not json')).toThrow();
  });

  it('should throw when reels field is missing', () => {
    expect(() => parseSlotResult('{"winningLines":[]}')).toThrow();
  });
});

// ============================================================================
// Slot Reel Position Validation (Requirements 29.7, 29.8)
// ============================================================================

describe('Slot Reel Position Validation (Requirements 29.7, 29.8)', () => {
  it('should validate correct 3x3 reel grid with valid symbols', () => {
    const result: SlotResult = {
      reels: [
        ['🍒', '🍋', '🍇'],
        ['⭐', '🔔', '💎'],
        ['7️⃣', '🃏', '🍒'],
      ],
      winningLines: [],
      totalWin: 0,
    };
    const { valid } = validateSlotResult(result);
    expect(valid).toBe(true);
  });

  it('should reject invalid symbol', () => {
    const result: SlotResult = {
      reels: [
        ['🍒', '🍋', '❌'],
        ['⭐', '🔔', '💎'],
        ['7️⃣', '🃏', '🍒'],
      ],
      winningLines: [],
      totalWin: 0,
    };
    const { valid, errors } = validateSlotResult(result);
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('Invalid symbol'))).toBe(true);
  });

  it('should reject reel with wrong number of symbols', () => {
    const result: SlotResult = {
      reels: [
        ['🍒', '🍋'],
        ['⭐', '🔔', '💎'],
        ['7️⃣', '🃏', '🍒'],
      ] as any,
      winningLines: [],
      totalWin: 0,
    };
    const { valid } = validateSlotResult(result);
    expect(valid).toBe(false);
  });

  it('should reject wrong number of reels', () => {
    const result: SlotResult = {
      reels: [
        ['🍒', '🍋', '🍇'],
        ['⭐', '🔔', '💎'],
      ] as any,
      winningLines: [],
      totalWin: 0,
    };
    const { valid } = validateSlotResult(result);
    expect(valid).toBe(false);
  });
});

// ============================================================================
// Slot Winning Line Validation (Requirements 29.7, 29.8)
// ============================================================================

describe('Slot Winning Line Validation (Requirements 29.7, 29.8)', () => {
  const validReels = [
    ['🍒', '🍋', '🍇'],
    ['⭐', '🔔', '💎'],
    ['7️⃣', '🃏', '🍒'],
  ];

  it('should accept valid winning line indices (0-19)', () => {
    const result: SlotResult = { reels: validReels, winningLines: [0, 9, 19], totalWin: 100 };
    expect(validateSlotResult(result).valid).toBe(true);
  });

  it('should reject winning line index > 19', () => {
    const result: SlotResult = { reels: validReels, winningLines: [20], totalWin: 0 };
    const { valid, errors } = validateSlotResult(result);
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('Invalid winning line index'))).toBe(true);
  });

  it('should reject negative winning line index', () => {
    const result: SlotResult = { reels: validReels, winningLines: [-1], totalWin: 0 };
    const { valid } = validateSlotResult(result);
    expect(valid).toBe(false);
  });
});

// ============================================================================
// Slot Format (Requirements 29.1-29.4)
// ============================================================================

describe('Slot Format (Requirements 29.1-29.4)', () => {
  it('should format slot result as human-readable string', () => {
    const result: SlotResult = {
      reels: [
        ['🍒', '🍒', '🍒'],
        ['🍋', '🍋', '🍋'],
        ['🍇', '🍇', '🍇'],
      ],
      winningLines: [0],
      totalWin: 300,
    };
    const formatted = formatSlotResult(result);
    expect(typeof formatted).toBe('string');
    expect(formatted.length).toBeGreaterThan(0);
    expect(formatted).toContain('300');
  });

  it('should show "Kazanan yok" when no winning lines', () => {
    const result: SlotResult = {
      reels: [
        ['🍒', '🍋', '🍇'],
        ['⭐', '🔔', '💎'],
        ['7️⃣', '🃏', '🍒'],
      ],
      winningLines: [],
      totalWin: 0,
    };
    const formatted = formatSlotResult(result);
    expect(formatted).toContain('Kazanan yok');
  });
});

// ============================================================================
// Blackjack Card Value (Requirements 30.1-30.4)
// ============================================================================

describe('Blackjack Card Values (Requirements 30.1-30.4)', () => {
  it('number cards should return face value', () => {
    expect(getCardValue('2')).toBe(2);
    expect(getCardValue('9')).toBe(9);
    expect(getCardValue('10')).toBe(10);
  });

  it('face cards should return 10', () => {
    expect(getCardValue('J')).toBe(10);
    expect(getCardValue('Q')).toBe(10);
    expect(getCardValue('K')).toBe(10);
  });

  it('Ace should return 11 initially', () => {
    expect(getCardValue('A')).toBe(11);
  });
});

// ============================================================================
// Blackjack Hand Total (Requirements 30.7, 30.8, 30.9)
// ============================================================================

describe('Blackjack Hand Total (Requirements 30.7, 30.8, 30.9)', () => {
  const card = (suit: BlackjackCard['suit'], value: BlackjackCard['value']): BlackjackCard => ({
    suit,
    value,
  });

  it('should calculate simple hand total', () => {
    const cards = [card('hearts', '7'), card('spades', '9')];
    const { total } = calculateHandTotal(cards);
    expect(total).toBe(16);
  });

  it('soft Ace should count as 11 when safe', () => {
    const cards = [card('hearts', 'A'), card('spades', '6')];
    const { total, isSoft } = calculateHandTotal(cards);
    expect(total).toBe(17);
    expect(isSoft).toBe(true);
  });

  it('Ace should convert to 1 to avoid bust', () => {
    const cards = [card('hearts', 'A'), card('spades', '9'), card('clubs', '7')];
    const { total, isSoft } = calculateHandTotal(cards);
    expect(total).toBe(17);
    expect(isSoft).toBe(false);
  });

  it('blackjack: Ace + face card = 21 soft', () => {
    const cards = [card('hearts', 'A'), card('spades', 'K')];
    const { total, isSoft } = calculateHandTotal(cards);
    expect(total).toBe(21);
    expect(isSoft).toBe(true);
  });

  it('bust: total > 21 with no Ace to convert', () => {
    const cards = [card('hearts', 'K'), card('spades', '9'), card('clubs', '8')];
    const { total } = calculateHandTotal(cards);
    expect(total).toBe(27);
  });
});

// ============================================================================
// Blackjack Serialization Round-Trip (Requirements 30.5, 30.6)
// ============================================================================

describe('Blackjack Serialization Round-Trip (Requirements 30.5, 30.6)', () => {
  const validHand: BlackjackHand = {
    cards: [
      { suit: 'hearts', value: 'A' },
      { suit: 'spades', value: 'K' },
    ],
    total: 21,
    isSoft: true,
  };

  it('should serialize and parse back to original', () => {
    const serialized = serializeBlackjackHand(validHand);
    const parsed = parseBlackjackHand(serialized);
    expect(parsed.cards).toEqual(validHand.cards);
    expect(parsed.total).toBe(validHand.total);
    expect(parsed.isSoft).toBe(validHand.isSoft);
  });

  it('should throw on invalid input', () => {
    expect(() => parseBlackjackHand('invalid')).toThrow();
  });
});

// ============================================================================
// Blackjack Suit Validation (Requirement 30.2)
// ============================================================================

describe('Blackjack Suit Validation (Requirement 30.2)', () => {
  it('should accept valid suits', () => {
    const hand: BlackjackHand = {
      cards: [
        { suit: 'hearts', value: 'A' },
        { suit: 'diamonds', value: 'K' },
      ],
      total: 21,
      isSoft: true,
    };
    expect(validateBlackjackHand(hand).valid).toBe(true);
  });

  it('should reject invalid suit', () => {
    const hand: BlackjackHand = {
      cards: [{ suit: 'jokers' as any, value: 'A' }],
      total: 11,
      isSoft: true,
    };
    const { valid, errors } = validateBlackjackHand(hand);
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('Invalid suit'))).toBe(true);
  });
});

// ============================================================================
// Blackjack Value Validation (Requirement 30.3)
// ============================================================================

describe('Blackjack Value Validation (Requirement 30.3)', () => {
  it('should reject invalid card value', () => {
    const hand: BlackjackHand = {
      cards: [{ suit: 'hearts', value: '11' as any }],
      total: 11,
      isSoft: false,
    };
    const { valid, errors } = validateBlackjackHand(hand);
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('Invalid value'))).toBe(true);
  });
});

// ============================================================================
// Blackjack Format (Requirements 30.7-30.9)
// ============================================================================

describe('Blackjack Format (Requirements 30.7-30.9)', () => {
  it('should format hand with suit symbols', () => {
    const hand: BlackjackHand = {
      cards: [
        { suit: 'hearts', value: 'A' },
        { suit: 'spades', value: 'K' },
      ],
      total: 21,
      isSoft: true,
    };
    const formatted = formatBlackjackHand(hand);
    expect(formatted).toContain('A♥');
    expect(formatted).toContain('K♠');
    expect(formatted).toContain('21');
    expect(formatted).toContain('Soft');
  });

  it('hard hand should not include "Soft"', () => {
    const hand: BlackjackHand = {
      cards: [
        { suit: 'hearts', value: '9' },
        { suit: 'clubs', value: '8' },
      ],
      total: 17,
      isSoft: false,
    };
    const formatted = formatBlackjackHand(hand);
    expect(formatted).not.toContain('Soft');
    expect(formatted).toContain('17');
  });
});
