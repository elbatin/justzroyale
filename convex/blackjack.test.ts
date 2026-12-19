/**
 * Blackjack Core Logic Tests
 * 
 * Bu test dosyası Blackjack core logic fonksiyonlarını test eder:
 * - calculateHandValue
 * - isBlackjack
 * - shuffleDeck
 * - dealCard
 */

import { describe, it, expect } from 'vitest';
import {
  calculateHandValue,
  isBlackjack,
  shuffleDeck,
  dealCard,
  isBust,
  isSoftHand,
  getCardDisplayValue,
  type Card,
} from './blackjack';

describe('calculateHandValue', () => {
  it('should calculate simple hand values correctly', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: '5' },
      { suit: 'diamonds', value: '7' }
    ];
    expect(calculateHandValue(cards)).toBe(12);
  });

  it('should count face cards as 10', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'K' },
      { suit: 'diamonds', value: 'Q' }
    ];
    expect(calculateHandValue(cards)).toBe(20);
  });

  it('should count Jack as 10', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'J' },
      { suit: 'diamonds', value: '5' }
    ];
    expect(calculateHandValue(cards)).toBe(15);
  });

  it('should count Ace as 11 when total is 21 or less', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: '9' }
    ];
    expect(calculateHandValue(cards)).toBe(20);
  });

  it('should count Ace as 1 when total would exceed 21', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'K' },
      { suit: 'clubs', value: '5' }
    ];
    // A(11) + K(10) + 5 = 26, but A becomes 1, so 1 + 10 + 5 = 16
    expect(calculateHandValue(cards)).toBe(16);
  });

  it('should handle multiple Aces correctly', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'A' },
      { suit: 'clubs', value: '9' }
    ];
    // A(11) + A(11) + 9 = 31, first A becomes 1: 1 + 11 + 9 = 21
    expect(calculateHandValue(cards)).toBe(21);
  });

  it('should handle three Aces correctly', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'A' },
      { suit: 'clubs', value: 'A' }
    ];
    // A(11) + A(1) + A(1) = 13
    expect(calculateHandValue(cards)).toBe(13);
  });

  it('should handle bust scenario', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'K' },
      { suit: 'diamonds', value: 'Q' },
      { suit: 'clubs', value: '5' }
    ];
    expect(calculateHandValue(cards)).toBe(25);
  });

  it('should handle empty hand', () => {
    const cards: Card[] = [];
    expect(calculateHandValue(cards)).toBe(0);
  });

  it('should handle single card', () => {
    const cards: Card[] = [{ suit: 'hearts', value: '7' }];
    expect(calculateHandValue(cards)).toBe(7);
  });
});

describe('isBlackjack', () => {
  it('should return true for Ace and 10', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: '10' }
    ];
    expect(isBlackjack(cards)).toBe(true);
  });

  it('should return true for Ace and King', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'K' }
    ];
    expect(isBlackjack(cards)).toBe(true);
  });

  it('should return true for Ace and Queen', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'Q' }
    ];
    expect(isBlackjack(cards)).toBe(true);
  });

  it('should return true for Ace and Jack', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'J' }
    ];
    expect(isBlackjack(cards)).toBe(true);
  });

  it('should return false for 21 with more than 2 cards', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: '7' },
      { suit: 'diamonds', value: '7' },
      { suit: 'clubs', value: '7' }
    ];
    expect(isBlackjack(cards)).toBe(false);
  });

  it('should return false for 2 cards not totaling 21', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'K' },
      { suit: 'diamonds', value: '9' }
    ];
    expect(isBlackjack(cards)).toBe(false);
  });

  it('should return false for single card', () => {
    const cards: Card[] = [{ suit: 'hearts', value: 'A' }];
    expect(isBlackjack(cards)).toBe(false);
  });

  it('should return false for empty hand', () => {
    const cards: Card[] = [];
    expect(isBlackjack(cards)).toBe(false);
  });
});

describe('shuffleDeck', () => {
  it('should create a deck with exactly 312 cards (6 decks)', () => {
    const deck = shuffleDeck();
    expect(deck.length).toBe(312);
  });

  it('should have 24 cards of each value (6 decks * 4 suits)', () => {
    const deck = shuffleDeck();
    const values = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    
    for (const value of values) {
      const count = deck.filter(card => card.value === value).length;
      expect(count).toBe(24); // 6 decks * 4 suits = 24
    }
  });

  it('should have 78 cards of each suit (6 decks * 13 values)', () => {
    const deck = shuffleDeck();
    const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
    
    for (const suit of suits) {
      const count = deck.filter(card => card.suit === suit).length;
      expect(count).toBe(78); // 6 decks * 13 values = 78
    }
  });

  it('should shuffle cards (not in original order)', () => {
    const deck1 = shuffleDeck();
    const deck2 = shuffleDeck();
    
    // İki karıştırılmış deste muhtemelen farklı olmalı
    // İlk 10 kartı karşılaştır
    let differentCards = 0;
    for (let i = 0; i < 10; i++) {
      if (deck1[i].suit !== deck2[i].suit || deck1[i].value !== deck2[i].value) {
        differentCards++;
      }
    }
    
    // En az 5 kart farklı olmalı (istatistiksel olarak çok yüksek olasılık)
    expect(differentCards).toBeGreaterThan(5);
  });

  it('should create valid cards only', () => {
    const deck = shuffleDeck();
    const validSuits = ['hearts', 'diamonds', 'clubs', 'spades'];
    const validValues = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    
    for (const card of deck) {
      expect(validSuits).toContain(card.suit);
      expect(validValues).toContain(card.value);
    }
  });
});

describe('dealCard', () => {
  it('should deal a card from the deck', () => {
    const deck = shuffleDeck();
    const initialLength = deck.length;
    
    const card = dealCard(deck);
    
    expect(card).toBeDefined();
    expect(deck.length).toBe(initialLength - 1);
  });

  it('should remove the dealt card from the deck', () => {
    const deck = shuffleDeck();
    const card = dealCard(deck);
    
    // Dağıtılan kart artık destede olmamalı
    const sameCard = deck.find(c => c.suit === card!.suit && c.value === card!.value);
    
    // Not: 6 deste olduğu için aynı kart hala destede olabilir
    // Ama toplam sayı 1 azalmış olmalı
    expect(deck.length).toBe(311);
  });

  it('should return undefined for empty deck', () => {
    const deck: Card[] = [];
    const card = dealCard(deck);
    
    expect(card).toBeUndefined();
  });

  it('should deal all cards from deck', () => {
    const deck = shuffleDeck();
    const dealtCards: Card[] = [];
    
    while (deck.length > 0) {
      const card = dealCard(deck);
      if (card) {
        dealtCards.push(card);
      }
    }
    
    expect(dealtCards.length).toBe(312);
    expect(deck.length).toBe(0);
  });

  it('should deal valid cards', () => {
    const deck = shuffleDeck();
    const validSuits = ['hearts', 'diamonds', 'clubs', 'spades'];
    const validValues = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    
    for (let i = 0; i < 10; i++) {
      const card = dealCard(deck);
      expect(card).toBeDefined();
      expect(validSuits).toContain(card!.suit);
      expect(validValues).toContain(card!.value);
    }
  });
});

describe('isBust', () => {
  it('should return true when hand value exceeds 21', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'K' },
      { suit: 'diamonds', value: 'Q' },
      { suit: 'clubs', value: '5' }
    ];
    expect(isBust(cards)).toBe(true);
  });

  it('should return false when hand value is 21', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'K' },
      { suit: 'diamonds', value: 'Q' },
      { suit: 'clubs', value: 'A' }
    ];
    expect(isBust(cards)).toBe(false);
  });

  it('should return false when hand value is less than 21', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: '5' },
      { suit: 'diamonds', value: '7' }
    ];
    expect(isBust(cards)).toBe(false);
  });
});

describe('isSoftHand', () => {
  it('should return true for Ace counted as 11', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: '6' }
    ];
    expect(isSoftHand(cards)).toBe(true);
  });

  it('should return false when Ace is counted as 1', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: 'K' },
      { suit: 'clubs', value: '5' }
    ];
    expect(isSoftHand(cards)).toBe(false);
  });

  it('should return false for hand without Ace', () => {
    const cards: Card[] = [
      { suit: 'hearts', value: 'K' },
      { suit: 'diamonds', value: '9' }
    ];
    expect(isSoftHand(cards)).toBe(false);
  });
});

describe('getCardDisplayValue', () => {
  it('should display card with suit symbol', () => {
    expect(getCardDisplayValue({ suit: 'hearts', value: 'A' })).toBe('A♥');
    expect(getCardDisplayValue({ suit: 'diamonds', value: 'K' })).toBe('K♦');
    expect(getCardDisplayValue({ suit: 'clubs', value: '10' })).toBe('10♣');
    expect(getCardDisplayValue({ suit: 'spades', value: '7' })).toBe('7♠');
  });
});
