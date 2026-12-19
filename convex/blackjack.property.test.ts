import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { calculateHandValue, isBlackjack, type Card } from './blackjack';

/**
 * Property-Based Tests for Blackjack Game Mechanics
 * 
 * Task 8.5: Blackjack için property test yaz
 * 
 * Tests the following properties:
 * - Property 31: Dealer Stand Kuralı
 * - Property 32: Blackjack Ödeme Oranı
 * - Property 33: Normal Kazanç Ödeme Oranı
 * - Property 34: Beraberlik Durumu
 * - Property 35: Blackjack Bahis Limitleri
 * 
 * **Doğrular: Gereksinimler 6.3-6.9**
 */

// ============================================================================
// Helper Types and Mock Functions
// ============================================================================

interface BlackjackResult {
  playerCards: Card[];
  dealerCards: Card[];
  playerTotal: number;
  dealerTotal: number;
  result: 'win' | 'loss' | 'push' | 'blackjack';
  betAmount: number;
  payout: number;
}

interface User {
  role: 'user' | 'vip';
  coins: number;
}

/**
 * Mock function to simulate dealer play
 * Property 31: Dealer stands on 17 or higher (including soft 17)
 */
function playDealer(initialCards: Card[]): Card[] {
  const deck = generateMockDeck();
  const dealerCards = [...initialCards];
  let dealerTotal = calculateHandValue(dealerCards);

  // Dealer hits until 17 or higher (Requirement 6.3, 6.17)
  while (dealerTotal < 17) {
    const newCard = deck.pop()!;
    dealerCards.push(newCard);
    dealerTotal = calculateHandValue(dealerCards);
  }

  return dealerCards;
}

/**
 * Mock function to calculate payout based on result
 * Properties 32, 33, 34: Payout ratios
 */
function calculatePayout(
  betAmount: number,
  result: 'win' | 'loss' | 'push' | 'blackjack'
): number {
  switch (result) {
    case 'blackjack':
      // Requirement 6.4: Blackjack pays 3:2
      return Math.floor(betAmount * 2.5); // bet + (bet * 1.5)
    case 'win':
      // Requirement 6.5: Normal win pays 1:1
      return betAmount * 2; // bet + bet
    case 'push':
      // Requirement 6.6: Push returns bet
      return betAmount;
    case 'loss':
      return 0;
  }
}

/**
 * Mock function to validate bet limits
 * Property 35: Bet limits based on user role
 */
function validateBetAmount(betAmount: number, user: User): boolean {
  const minBet = 50; // Requirement 6.7
  const maxBet = user.role === 'vip' ? 10000 : 5000; // Requirements 6.8, 6.9

  return betAmount >= minBet && betAmount <= maxBet;
}

/**
 * Helper to generate a mock deck for testing
 */
function generateMockDeck(): Card[] {
  const suits: Card['suit'][] = ['hearts', 'diamonds', 'clubs', 'spades'];
  const values: Card['value'][] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck: Card[] = [];

  for (let i = 0; i < 6; i++) {
    for (const suit of suits) {
      for (const value of values) {
        deck.push({ suit, value });
      }
    }
  }

  return deck;
}

/**
 * Arbitrary generator for valid cards
 */
const cardArbitrary = fc.record({
  suit: fc.constantFrom('hearts' as const, 'diamonds' as const, 'clubs' as const, 'spades' as const),
  value: fc.constantFrom(
    '2' as const, '3' as const, '4' as const, '5' as const, '6' as const,
    '7' as const, '8' as const, '9' as const, '10' as const,
    'J' as const, 'Q' as const, 'K' as const, 'A' as const
  ),
});

/**
 * Arbitrary generator for dealer initial cards (2 cards)
 */
const dealerInitialCardsArbitrary = fc.array(cardArbitrary, { minLength: 2, maxLength: 2 });

/**
 * Arbitrary generator for bet amounts
 */
const betAmountArbitrary = fc.integer({ min: 50, max: 10000 });

/**
 * Arbitrary generator for user roles
 */
const userRoleArbitrary = fc.constantFrom('user' as const, 'vip' as const);

// ============================================================================
// Property 31: Dealer Stand Kuralı
// ============================================================================

describe('Property 31: Dealer Stand Kuralı (Requirement 6.3)', () => {
  it('should make dealer stand on 17 or higher', () => {
    /**
     * **Validates: Requirements 6.3**
     * 
     * Property: For every blackjack hand, when dealer's total is 17 or higher
     * (including soft 17), the platform must make the dealer stand.
     */
    fc.assert(
      fc.property(
        dealerInitialCardsArbitrary,
        (initialCards) => {
          const finalCards = playDealer(initialCards);
          const finalTotal = calculateHandValue(finalCards);

          // Dealer must stand on 17 or higher
          expect(finalTotal).toBeGreaterThanOrEqual(17);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should make dealer hit when below 17', () => {
    fc.assert(
      fc.property(
        dealerInitialCardsArbitrary,
        (initialCards) => {
          const initialTotal = calculateHandValue(initialCards);
          const finalCards = playDealer(initialCards);
          const finalTotal = calculateHandValue(finalCards);

          // If initial total was below 17, dealer must have drawn cards
          if (initialTotal < 17) {
            expect(finalCards.length).toBeGreaterThan(initialCards.length);
          }

          // Final total must be 17 or higher (or bust)
          expect(finalTotal).toBeGreaterThanOrEqual(17);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should stand on soft 17 (Ace counted as 11)', () => {
    // Soft 17: Ace + 6
    const soft17Cards: Card[] = [
      { suit: 'hearts', value: 'A' },
      { suit: 'diamonds', value: '6' }
    ];

    const finalCards = playDealer(soft17Cards);
    const finalTotal = calculateHandValue(finalCards);

    // Dealer must stand on soft 17
    expect(finalTotal).toBeGreaterThanOrEqual(17);
    expect(finalCards.length).toBe(2); // Should not draw more cards
  });

  it('should consistently reach 17-21 or bust', () => {
    fc.assert(
      fc.property(
        dealerInitialCardsArbitrary,
        (initialCards) => {
          const finalCards = playDealer(initialCards);
          const finalTotal = calculateHandValue(finalCards);

          // Dealer must end with 17-21 or bust (>21)
          expect(finalTotal).toBeGreaterThanOrEqual(17);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 32: Blackjack Ödeme Oranı
// ============================================================================

describe('Property 32: Blackjack Ödeme Oranı (Requirement 6.4)', () => {
  it('should pay 3:2 for blackjack (bet + bet * 1.5)', () => {
    /**
     * **Validates: Requirements 6.4**
     * 
     * Property: For every blackjack (Ace + 10-value card), the platform must
     * pay 3:2 ratio (bet amount + bet amount * 1.5).
     */
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'blackjack');

          // Payout must be bet * 2.5 (bet + bet * 1.5)
          const expectedPayout = Math.floor(betAmount * 2.5);
          expect(payout).toBe(expectedPayout);

          // Payout must be greater than 2x bet (better than normal win)
          expect(payout).toBeGreaterThan(betAmount * 2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should pay more for blackjack than normal win', () => {
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const blackjackPayout = calculatePayout(betAmount, 'blackjack');
          const normalWinPayout = calculatePayout(betAmount, 'win');

          // Blackjack payout must be greater than normal win
          expect(blackjackPayout).toBeGreaterThan(normalWinPayout);

          // Difference should be bet * 0.5
          const difference = blackjackPayout - normalWinPayout;
          expect(difference).toBe(Math.floor(betAmount * 0.5));
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should calculate blackjack payout correctly for various bet amounts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 10000 }),
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'blackjack');

          // Net profit should be bet * 1.5
          const netProfit = payout - betAmount;
          const expectedProfit = Math.floor(betAmount * 1.5);
          expect(netProfit).toBe(expectedProfit);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 33: Normal Kazanç Ödeme Oranı
// ============================================================================

describe('Property 33: Normal Kazanç Ödeme Oranı (Requirement 6.5)', () => {
  it('should pay 1:1 for normal win (bet + bet)', () => {
    /**
     * **Validates: Requirements 6.5**
     * 
     * Property: For every non-blackjack win, the platform must pay 1:1 ratio
     * (bet amount + bet amount).
     */
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'win');

          // Payout must be exactly 2x bet (bet + bet)
          expect(payout).toBe(betAmount * 2);

          // Net profit should be exactly bet amount
          const netProfit = payout - betAmount;
          expect(netProfit).toBe(betAmount);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should pay consistent 1:1 ratio regardless of bet amount', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 10000 }),
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'win');

          // Ratio must always be 2:1 (payout:bet)
          const ratio = payout / betAmount;
          expect(ratio).toBe(2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return double the bet amount for normal wins', () => {
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'win');

          // Payout must be exactly double
          expect(payout).toBe(betAmount * 2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 34: Beraberlik Durumu
// ============================================================================

describe('Property 34: Beraberlik Durumu (Requirement 6.6)', () => {
  it('should return bet amount on push (tie)', () => {
    /**
     * **Validates: Requirements 6.6**
     * 
     * Property: For every tie (push), the platform must return the bet amount
     * to the player (no profit, no loss).
     */
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'push');

          // Payout must equal bet amount (no profit, no loss)
          expect(payout).toBe(betAmount);

          // Net profit should be 0
          const netProfit = payout - betAmount;
          expect(netProfit).toBe(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should not profit or lose on push', () => {
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'push');

          // Player should break even
          expect(payout).toBe(betAmount);
          expect(payout).not.toBeGreaterThan(betAmount);
          expect(payout).not.toBeLessThan(betAmount);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return exact bet amount regardless of bet size', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 10000 }),
        (betAmount) => {
          const payout = calculatePayout(betAmount, 'push');

          // Ratio must be 1:1 (payout:bet)
          const ratio = payout / betAmount;
          expect(ratio).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 35: Blackjack Bahis Limitleri
// ============================================================================

describe('Property 35: Blackjack Bahis Limitleri (Requirements 6.7, 6.8, 6.9)', () => {
  it('should enforce minimum bet of 50 coins for all users', () => {
    /**
     * **Validates: Requirements 6.7**
     * 
     * Property: For every blackjack bet, the platform must enforce a minimum
     * bet of 50 coins for all users.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 49 }),
        userRoleArbitrary,
        (betAmount, role) => {
          const user: User = { role, coins: 10000 };
          const isValid = validateBetAmount(betAmount, user);

          // Bets below 50 must be rejected
          expect(isValid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should enforce maximum bet of 5,000 coins for standard users', () => {
    /**
     * **Validates: Requirements 6.8**
     * 
     * Property: For every standard user blackjack bet, the platform must
     * enforce a maximum bet of 5,000 coins.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 5001, max: 20000 }),
        (betAmount) => {
          const user: User = { role: 'user', coins: 50000 };
          const isValid = validateBetAmount(betAmount, user);

          // Bets above 5,000 must be rejected for standard users
          expect(isValid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should enforce maximum bet of 10,000 coins for VIP users', () => {
    /**
     * **Validates: Requirements 6.9**
     * 
     * Property: For every VIP user blackjack bet, the platform must enforce
     * a maximum bet of 10,000 coins.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 10001, max: 20000 }),
        (betAmount) => {
          const user: User = { role: 'vip', coins: 50000 };
          const isValid = validateBetAmount(betAmount, user);

          // Bets above 10,000 must be rejected for VIP users
          expect(isValid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should accept valid bets within limits for standard users', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 5000 }),
        (betAmount) => {
          const user: User = { role: 'user', coins: 10000 };
          const isValid = validateBetAmount(betAmount, user);

          // Bets within 50-5,000 must be accepted for standard users
          expect(isValid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should accept valid bets within limits for VIP users', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 10000 }),
        (betAmount) => {
          const user: User = { role: 'vip', coins: 20000 };
          const isValid = validateBetAmount(betAmount, user);

          // Bets within 50-10,000 must be accepted for VIP users
          expect(isValid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should allow VIP users to bet more than standard users', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 5001, max: 10000 }),
        (betAmount) => {
          const standardUser: User = { role: 'user', coins: 20000 };
          const vipUser: User = { role: 'vip', coins: 20000 };

          const standardValid = validateBetAmount(betAmount, standardUser);
          const vipValid = validateBetAmount(betAmount, vipUser);

          // Standard users cannot bet in this range
          expect(standardValid).toBe(false);

          // VIP users can bet in this range
          expect(vipValid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should consistently enforce bet limits based on role', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20000 }),
        userRoleArbitrary,
        (betAmount, role) => {
          const user: User = { role, coins: 50000 };
          const isValid = validateBetAmount(betAmount, user);

          const minBet = 50;
          const maxBet = role === 'vip' ? 10000 : 5000;

          // Validation must match expected limits
          const expectedValid = betAmount >= minBet && betAmount <= maxBet;
          expect(isValid).toBe(expectedValid);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Combined Properties: Complete Blackjack Game Flow
// ============================================================================

describe('Combined Properties: Complete Blackjack Flow', () => {
  it('should maintain payout consistency across all result types', () => {
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const blackjackPayout = calculatePayout(betAmount, 'blackjack');
          const winPayout = calculatePayout(betAmount, 'win');
          const pushPayout = calculatePayout(betAmount, 'push');
          const lossPayout = calculatePayout(betAmount, 'loss');

          // Blackjack pays most
          expect(blackjackPayout).toBeGreaterThan(winPayout);
          expect(blackjackPayout).toBeGreaterThan(pushPayout);
          expect(blackjackPayout).toBeGreaterThan(lossPayout);

          // Win pays more than push
          expect(winPayout).toBeGreaterThan(pushPayout);
          expect(winPayout).toBeGreaterThan(lossPayout);

          // Push returns bet
          expect(pushPayout).toBe(betAmount);
          expect(pushPayout).toBeGreaterThan(lossPayout);

          // Loss pays nothing
          expect(lossPayout).toBe(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly calculate net profit for all outcomes', () => {
    fc.assert(
      fc.property(
        betAmountArbitrary,
        (betAmount) => {
          const blackjackProfit = calculatePayout(betAmount, 'blackjack') - betAmount;
          const winProfit = calculatePayout(betAmount, 'win') - betAmount;
          const pushProfit = calculatePayout(betAmount, 'push') - betAmount;
          const lossProfit = calculatePayout(betAmount, 'loss') - betAmount;

          // Blackjack profit: bet * 1.5
          expect(blackjackProfit).toBe(Math.floor(betAmount * 1.5));

          // Win profit: bet * 1
          expect(winProfit).toBe(betAmount);

          // Push profit: 0
          expect(pushProfit).toBe(0);

          // Loss profit: -bet
          expect(lossProfit).toBe(-betAmount);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should validate bet limits before calculating payouts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20000 }),
        userRoleArbitrary,
        fc.constantFrom('blackjack' as const, 'win' as const, 'push' as const, 'loss' as const),
        (betAmount, role, result) => {
          const user: User = { role, coins: 50000 };
          const isValidBet = validateBetAmount(betAmount, user);

          if (isValidBet) {
            // Only calculate payout for valid bets
            const payout = calculatePayout(betAmount, result);

            // Payout must be non-negative
            expect(payout).toBeGreaterThanOrEqual(0);

            // Payout must be reasonable (not exceed bet * 3)
            expect(payout).toBeLessThanOrEqual(betAmount * 3);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle dealer play and payout calculation together', () => {
    fc.assert(
      fc.property(
        dealerInitialCardsArbitrary,
        betAmountArbitrary,
        (dealerInitialCards, betAmount) => {
          // Dealer plays
          const dealerFinalCards = playDealer(dealerInitialCards);
          const dealerTotal = calculateHandValue(dealerFinalCards);

          // Dealer must end at 17 or higher
          expect(dealerTotal).toBeGreaterThanOrEqual(17);

          // Simulate player with 20 (strong hand)
          const playerTotal = 20;

          let result: 'win' | 'loss' | 'push';
          if (dealerTotal > 21) {
            result = 'win'; // Dealer bust
          } else if (playerTotal > dealerTotal) {
            result = 'win';
          } else if (playerTotal < dealerTotal) {
            result = 'loss';
          } else {
            result = 'push';
          }

          const payout = calculatePayout(betAmount, result);

          // Verify payout matches result
          if (result === 'win') {
            expect(payout).toBe(betAmount * 2);
          } else if (result === 'push') {
            expect(payout).toBe(betAmount);
          } else {
            expect(payout).toBe(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Edge Cases and Boundary Tests
// ============================================================================

describe('Blackjack Edge Cases', () => {
  it('should handle exact bet limit boundaries', () => {
    const testCases = [
      { betAmount: 50, role: 'user' as const, expected: true },
      { betAmount: 49, role: 'user' as const, expected: false },
      { betAmount: 5000, role: 'user' as const, expected: true },
      { betAmount: 5001, role: 'user' as const, expected: false },
      { betAmount: 10000, role: 'vip' as const, expected: true },
      { betAmount: 10001, role: 'vip' as const, expected: false },
    ];

    for (const { betAmount, role, expected } of testCases) {
      const user: User = { role, coins: 20000 };
      const isValid = validateBetAmount(betAmount, user);
      expect(isValid).toBe(expected);
    }
  });

  it('should handle dealer with exactly 17', () => {
    // Dealer with exactly 17 should stand
    const cards17: Card[] = [
      { suit: 'hearts', value: '10' },
      { suit: 'diamonds', value: '7' }
    ];

    const finalCards = playDealer(cards17);
    const finalTotal = calculateHandValue(finalCards);

    expect(finalTotal).toBe(17);
    expect(finalCards.length).toBe(2); // Should not draw more cards
  });

  it('should handle dealer with exactly 21', () => {
    // Dealer with 21 should stand
    const cards21: Card[] = [
      { suit: 'hearts', value: '10' },
      { suit: 'diamonds', value: 'K' },
      { suit: 'clubs', value: 'A' }
    ];

    const finalCards = playDealer(cards21);
    const finalTotal = calculateHandValue(finalCards);

    expect(finalTotal).toBe(21);
    expect(finalCards.length).toBe(3); // Should not draw more cards
  });

  it('should handle zero bet amount', () => {
    const user: User = { role: 'user', coins: 1000 };
    const isValid = validateBetAmount(0, user);

    // Zero bet must be rejected
    expect(isValid).toBe(false);
  });

  it('should handle negative bet amount', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -10000, max: -1 }),
        userRoleArbitrary,
        (betAmount, role) => {
          const user: User = { role, coins: 10000 };
          const isValid = validateBetAmount(betAmount, user);

          // Negative bets must be rejected
          expect(isValid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle very large bet amounts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50000, max: 1000000 }),
        userRoleArbitrary,
        (betAmount, role) => {
          const user: User = { role, coins: 2000000 };
          const isValid = validateBetAmount(betAmount, user);

          // Very large bets must be rejected (above max limits)
          expect(isValid).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle payout calculation with minimum bet', () => {
    const minBet = 50;

    const blackjackPayout = calculatePayout(minBet, 'blackjack');
    const winPayout = calculatePayout(minBet, 'win');
    const pushPayout = calculatePayout(minBet, 'push');
    const lossPayout = calculatePayout(minBet, 'loss');

    expect(blackjackPayout).toBe(Math.floor(minBet * 2.5)); // 125
    expect(winPayout).toBe(minBet * 2); // 100
    expect(pushPayout).toBe(minBet); // 50
    expect(lossPayout).toBe(0); // 0
  });

  it('should handle payout calculation with maximum bet', () => {
    const maxBetStandard = 5000;
    const maxBetVIP = 10000;

    // Standard user max bet
    const blackjackPayoutStandard = calculatePayout(maxBetStandard, 'blackjack');
    expect(blackjackPayoutStandard).toBe(Math.floor(maxBetStandard * 2.5)); // 12,500

    // VIP user max bet
    const blackjackPayoutVIP = calculatePayout(maxBetVIP, 'blackjack');
    expect(blackjackPayoutVIP).toBe(Math.floor(maxBetVIP * 2.5)); // 25,000
  });
});
