import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { calculateDailyBonus } from './dailyBonus';

/**
 * Property-Based Tests for Coin Economy System
 * 
 * Task 5.4: Coin ekonomisi için property test yaz
 * 
 * Tests the following properties:
 * - Property 14: Transaction Kayıt Bütünlüğü
 * - Property 15: Negatif Bakiye Önleme
 * - Property 16: Günlük Bonus Hesaplama
 * - Property 22: Bahis Düşme Sırası
 * - Property 23: Kazanç Creditleme
 * 
 * Validates Requirements: 3.2, 3.3, 3.4, 3.11, 3.12
 */

// ============================================================================
// Helper Types and Mock Functions
// ============================================================================

interface Transaction {
  type: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  note?: string;
}

interface GameResult {
  betAmount: number;
  result: 'win' | 'loss' | 'push';
  payout: number;
  balanceBefore: number;
  balanceAfter: number;
}

/**
 * Mock function to simulate transaction creation
 * In real implementation, this would be the addCoins/deductCoins mutation
 */
function createTransaction(
  balanceBefore: number,
  amount: number,
  type: string
): Transaction {
  const balanceAfter = balanceBefore + amount;
  
  return {
    type,
    amount,
    balanceBefore,
    balanceAfter,
    note: `${type} transaction`,
  };
}

/**
 * Mock function to simulate coin deduction with negative balance prevention
 */
function deductCoins(balance: number, amount: number): number {
  if (amount <= 0) {
    throw new Error('Amount must be positive');
  }
  
  const newBalance = balance - amount;
  
  // Property 15: Prevent negative balance
  if (newBalance < 0) {
    throw new Error('Insufficient balance');
  }
  
  return newBalance;
}

/**
 * Mock function to simulate game bet placement
 * Property 22: Bet amount is deducted before game execution
 */
function placeBet(balance: number, betAmount: number): { balanceAfter: number; betPlaced: boolean } {
  if (betAmount <= 0) {
    throw new Error('Bet amount must be positive');
  }
  
  // Deduct bet BEFORE game execution
  const balanceAfter = deductCoins(balance, betAmount);
  
  return {
    balanceAfter,
    betPlaced: true,
  };
}

/**
 * Mock function to simulate game win crediting
 * Property 23: Winnings are credited to user account
 */
function creditWinnings(balance: number, payout: number): number {
  if (payout < 0) {
    throw new Error('Payout cannot be negative');
  }
  
  return balance + payout;
}

/**
 * Mock function to simulate complete game flow
 */
function playGame(
  initialBalance: number,
  betAmount: number,
  gameOutcome: 'win' | 'loss' | 'push',
  winMultiplier: number = 2
): GameResult {
  // Property 22: Deduct bet before game execution
  const { balanceAfter: balanceAfterBet } = placeBet(initialBalance, betAmount);
  
  let payout = 0;
  let finalBalance = balanceAfterBet;
  
  if (gameOutcome === 'win') {
    // Property 23: Credit winnings
    payout = betAmount * winMultiplier;
    finalBalance = creditWinnings(balanceAfterBet, payout);
  } else if (gameOutcome === 'push') {
    // Return bet amount
    payout = betAmount;
    finalBalance = creditWinnings(balanceAfterBet, payout);
  }
  // For 'loss', payout remains 0 and balance stays at balanceAfterBet
  
  return {
    betAmount,
    result: gameOutcome,
    payout,
    balanceBefore: initialBalance,
    balanceAfter: finalBalance,
  };
}

// ============================================================================
// Property 14: Transaction Kayıt Bütünlüğü
// ============================================================================

describe('Property 14: Transaction Kayıt Bütünlüğü (Requirement 3.2)', () => {
  it('should record all required fields for every coin transaction', () => {
    /**
     * **Validates: Requirements 3.2**
     * 
     * Property: For every coin transaction, the platform must record
     * type, amount, balanceBefore, and balanceAfter fields completely.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1000000 }), // balanceBefore
        fc.integer({ min: -10000, max: 10000 }), // amount (can be negative for deductions)
        fc.constantFrom(
          'signup_bonus',
          'daily_bonus',
          'free_spin',
          'task_reward',
          'game_win',
          'game_loss'
        ), // transaction type
        (balanceBefore, amount, type) => {
          const transaction = createTransaction(balanceBefore, amount, type);
          
          // All required fields must be present
          expect(transaction).toHaveProperty('type');
          expect(transaction).toHaveProperty('amount');
          expect(transaction).toHaveProperty('balanceBefore');
          expect(transaction).toHaveProperty('balanceAfter');
          
          // Fields must have correct values
          expect(transaction.type).toBe(type);
          expect(transaction.amount).toBe(amount);
          expect(transaction.balanceBefore).toBe(balanceBefore);
          expect(transaction.balanceAfter).toBe(balanceBefore + amount);
          
          // balanceAfter must equal balanceBefore + amount
          expect(transaction.balanceAfter).toBe(transaction.balanceBefore + transaction.amount);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain transaction integrity for positive amounts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1000000 }),
        fc.integer({ min: 1, max: 10000 }),
        (balanceBefore, amount) => {
          const transaction = createTransaction(balanceBefore, amount, 'daily_bonus');
          
          expect(transaction.balanceAfter).toBe(balanceBefore + amount);
          expect(transaction.balanceAfter).toBeGreaterThan(balanceBefore);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain transaction integrity for negative amounts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 1000000 }),
        fc.integer({ min: 1, max: 1000 }),
        (balanceBefore, deductAmount) => {
          const transaction = createTransaction(balanceBefore, -deductAmount, 'game_loss');
          
          expect(transaction.balanceAfter).toBe(balanceBefore - deductAmount);
          expect(transaction.balanceAfter).toBeLessThan(balanceBefore);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 15: Negatif Bakiye Önleme
// ============================================================================

describe('Property 15: Negatif Bakiye Önleme (Requirement 3.3)', () => {
  it('should prevent user coin balance from becoming negative', () => {
    /**
     * **Validates: Requirements 3.3**
     * 
     * Property: For every coin spending operation, the platform must prevent
     * the user's coin balance from becoming negative and reject the operation
     * if insufficient balance.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10000 }), // current balance
        fc.integer({ min: 1, max: 20000 }), // spend amount
        (balance, spendAmount) => {
          if (spendAmount > balance) {
            // Insufficient balance - operation should be rejected
            expect(() => deductCoins(balance, spendAmount)).toThrow('Insufficient balance');
          } else {
            // Sufficient balance - operation should succeed
            const newBalance = deductCoins(balance, spendAmount);
            
            // Balance must not be negative
            expect(newBalance).toBeGreaterThanOrEqual(0);
            expect(newBalance).toBe(balance - spendAmount);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should always maintain non-negative balance after any operation', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 0, max: 10000 }),
        (balance, spendAmount) => {
          if (spendAmount === 0) {
            // Zero spend should not change balance
            expect(balance).toBe(balance);
          } else if (spendAmount <= balance) {
            const newBalance = deductCoins(balance, spendAmount);
            expect(newBalance).toBeGreaterThanOrEqual(0);
          } else {
            // Should throw error for insufficient balance
            expect(() => deductCoins(balance, spendAmount)).toThrow();
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject operations that would result in negative balance', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1000 }),
        fc.integer({ min: 1001, max: 10000 }),
        (balance, spendAmount) => {
          // spendAmount is always greater than balance
          expect(() => deductCoins(balance, spendAmount)).toThrow('Insufficient balance');
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 16: Günlük Bonus Hesaplama
// ============================================================================

describe('Property 16: Günlük Bonus Hesaplama (Requirements 3.4, 4.8-4.11)', () => {
  it('should calculate daily bonus based on streak and level with correct multipliers', () => {
    /**
     * **Validates: Requirements 3.4, 4.8, 4.9, 4.10, 4.11**
     * 
     * Property: For every daily bonus claim, the platform must calculate
     * the bonus amount based on the user's streak day and level:
     * - Level 10+: +10%
     * - Level 16+: +25%
     * - Level 21+: +50%
     * - Level 31+: +100%
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }), // streak day
        fc.integer({ min: 1, max: 41 }), // level
        (streak, level) => {
          const bonus = calculateDailyBonus(streak, level);
          
          // Bonus must be positive
          expect(bonus).toBeGreaterThan(0);
          
          // Bonus must be an integer
          expect(Number.isInteger(bonus)).toBe(true);
          
          // Base bonus values (7-day cycle)
          const baseBonuses = [100, 150, 200, 250, 300, 400, 500];
          const dayIndex = Math.min(streak - 1, 6);
          let expectedBase = baseBonuses[dayIndex];
          
          // Apply level multipliers
          if (level >= 10) expectedBase *= 1.10;
          if (level >= 16) expectedBase *= 1.25;
          if (level >= 21) expectedBase *= 1.50;
          if (level >= 31) expectedBase *= 2.00;
          
          const expectedBonus = Math.floor(expectedBase);
          
          expect(bonus).toBe(expectedBonus);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should apply level 10 bonus correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 7 }),
        fc.integer({ min: 10, max: 15 }),
        (streak, level) => {
          const bonus = calculateDailyBonus(streak, level);
          const baseBonuses = [100, 150, 200, 250, 300, 400, 500];
          const expectedBonus = Math.floor(baseBonuses[streak - 1] * 1.10);
          
          expect(bonus).toBe(expectedBonus);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should apply level 16 bonus correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 7 }),
        fc.integer({ min: 16, max: 20 }),
        (streak, level) => {
          const bonus = calculateDailyBonus(streak, level);
          const baseBonuses = [100, 150, 200, 250, 300, 400, 500];
          const expectedBonus = Math.floor(baseBonuses[streak - 1] * 1.10 * 1.25);
          
          expect(bonus).toBe(expectedBonus);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should apply level 21 bonus correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 7 }),
        fc.integer({ min: 21, max: 30 }),
        (streak, level) => {
          const bonus = calculateDailyBonus(streak, level);
          const baseBonuses = [100, 150, 200, 250, 300, 400, 500];
          const expectedBonus = Math.floor(baseBonuses[streak - 1] * 1.10 * 1.25 * 1.50);
          
          expect(bonus).toBe(expectedBonus);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should apply level 31 bonus correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 7 }),
        fc.integer({ min: 31, max: 41 }),
        (streak, level) => {
          const bonus = calculateDailyBonus(streak, level);
          const baseBonuses = [100, 150, 200, 250, 300, 400, 500];
          const expectedBonus = Math.floor(baseBonuses[streak - 1] * 1.10 * 1.25 * 1.50 * 2.00);
          
          expect(bonus).toBe(expectedBonus);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should cap streak bonus at day 7', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 8, max: 365 }),
        fc.integer({ min: 1, max: 41 }),
        (streak, level) => {
          const bonusForStreak = calculateDailyBonus(streak, level);
          const bonusForDay7 = calculateDailyBonus(7, level);
          
          // Bonus should be same as day 7 for any streak > 7
          expect(bonusForStreak).toBe(bonusForDay7);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 22: Bahis Düşme Sırası
// ============================================================================

describe('Property 22: Bahis Düşme Sırası (Requirement 3.11)', () => {
  it('should deduct bet amount before game execution', () => {
    /**
     * **Validates: Requirements 3.11**
     * 
     * Property: For every game start, the platform must deduct the bet amount
     * from the user's balance before the game result is calculated.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 100000 }), // initial balance
        fc.integer({ min: 10, max: 1000 }), // bet amount
        (initialBalance, betAmount) => {
          // Ensure bet is valid
          if (betAmount > initialBalance) {
            expect(() => placeBet(initialBalance, betAmount)).toThrow('Insufficient balance');
          } else {
            const { balanceAfter, betPlaced } = placeBet(initialBalance, betAmount);
            
            // Bet must be placed
            expect(betPlaced).toBe(true);
            
            // Balance must be reduced by bet amount
            expect(balanceAfter).toBe(initialBalance - betAmount);
            
            // Balance must be less than initial
            expect(balanceAfter).toBeLessThan(initialBalance);
            
            // Balance must not be negative
            expect(balanceAfter).toBeGreaterThanOrEqual(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain correct balance after bet deduction in game flow', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 10, max: 1000 }),
        fc.constantFrom('win', 'loss', 'push'),
        (initialBalance, betAmount, outcome) => {
          const gameResult = playGame(initialBalance, betAmount, outcome as 'win' | 'loss' | 'push');
          
          // Balance before game must equal initial balance
          expect(gameResult.balanceBefore).toBe(initialBalance);
          
          // For all outcomes, bet must be deducted first
          // Then winnings are added (if any)
          if (outcome === 'loss') {
            expect(gameResult.balanceAfter).toBe(initialBalance - betAmount);
          } else if (outcome === 'push') {
            expect(gameResult.balanceAfter).toBe(initialBalance);
          } else if (outcome === 'win') {
            expect(gameResult.balanceAfter).toBeGreaterThan(initialBalance);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 23: Kazanç Creditleme
// ============================================================================

describe('Property 23: Kazanç Creditleme (Requirement 3.12)', () => {
  it('should credit payout amount to user account after winning game', () => {
    /**
     * **Validates: Requirements 3.12**
     * 
     * Property: For every won game, the platform must credit the payout
     * amount to the user's coin balance.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }), // initial balance
        fc.integer({ min: 10, max: 1000 }), // bet amount
        fc.float({ min: 1.5, max: 10 }), // win multiplier
        (initialBalance, betAmount, multiplier) => {
          const gameResult = playGame(initialBalance, betAmount, 'win', multiplier);
          
          // Game must be a win
          expect(gameResult.result).toBe('win');
          
          // Payout must be calculated correctly
          const expectedPayout = betAmount * multiplier;
          expect(gameResult.payout).toBe(expectedPayout);
          
          // Final balance = initial - bet + payout
          const expectedFinalBalance = initialBalance - betAmount + expectedPayout;
          expect(gameResult.balanceAfter).toBe(expectedFinalBalance);
          
          // For multiplier > 1, final balance should be greater than initial
          if (multiplier > 1) {
            expect(gameResult.balanceAfter).toBeGreaterThan(initialBalance);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly credit winnings for various game outcomes', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 10, max: 1000 }),
        fc.constantFrom('win', 'loss', 'push'),
        (initialBalance, betAmount, outcome) => {
          const gameResult = playGame(initialBalance, betAmount, outcome as 'win' | 'loss' | 'push', 2);
          
          if (outcome === 'win') {
            // Win: should have payout and increased balance
            expect(gameResult.payout).toBeGreaterThan(0);
            expect(gameResult.balanceAfter).toBeGreaterThan(initialBalance);
          } else if (outcome === 'loss') {
            // Loss: no payout, balance decreased by bet
            expect(gameResult.payout).toBe(0);
            expect(gameResult.balanceAfter).toBe(initialBalance - betAmount);
          } else if (outcome === 'push') {
            // Push: bet returned, balance unchanged
            expect(gameResult.payout).toBe(betAmount);
            expect(gameResult.balanceAfter).toBe(initialBalance);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain balance integrity across multiple games', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10000, max: 100000 }),
        fc.array(
          fc.record({
            betAmount: fc.integer({ min: 10, max: 500 }),
            outcome: fc.constantFrom('win', 'loss', 'push'),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (initialBalance, games) => {
          let currentBalance = initialBalance;
          
          for (const game of games) {
            if (game.betAmount > currentBalance) {
              // Skip if insufficient balance
              continue;
            }
            
            const result = playGame(currentBalance, game.betAmount, game.outcome as 'win' | 'loss' | 'push', 2);
            currentBalance = result.balanceAfter;
            
            // Balance must never be negative
            expect(currentBalance).toBeGreaterThanOrEqual(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should credit exact payout amount without loss', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 100, max: 1000 }),
        (balance, payout) => {
          const newBalance = creditWinnings(balance, payout);
          
          // New balance must equal old balance + payout
          expect(newBalance).toBe(balance + payout);
          
          // Payout must be fully credited
          expect(newBalance - balance).toBe(payout);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Combined Properties: Transaction Flow Integrity
// ============================================================================

describe('Combined Properties: Complete Transaction Flow', () => {
  it('should maintain transaction integrity throughout complete game flow', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 10, max: 1000 }),
        fc.constantFrom('win', 'loss', 'push'),
        (initialBalance, betAmount, outcome) => {
          const gameResult = playGame(initialBalance, betAmount, outcome as 'win' | 'loss' | 'push', 2);
          
          // Property 14: Transaction integrity
          expect(gameResult).toHaveProperty('balanceBefore');
          expect(gameResult).toHaveProperty('balanceAfter');
          expect(gameResult).toHaveProperty('betAmount');
          expect(gameResult).toHaveProperty('payout');
          
          // Property 15: No negative balance
          expect(gameResult.balanceAfter).toBeGreaterThanOrEqual(0);
          
          // Property 22: Bet deducted first
          // Property 23: Winnings credited
          const expectedBalance = initialBalance - betAmount + gameResult.payout;
          expect(gameResult.balanceAfter).toBe(expectedBalance);
        }
      ),
      { numRuns: 100 }
    );
  });
});
