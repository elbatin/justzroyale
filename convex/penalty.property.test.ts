import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  generatePenaltyRound,
  verifyPenaltyResult,
  isPenaltyGoal,
  calculatePenaltyMultiplier,
  calculatePenaltyPayout,
  isValidDirection,
  isValidPenaltyBet,
  PenaltyDirection,
  PenaltyMode,
} from './penalty';

/**
 * Property-Based Tests for Penalty Game System
 * 
 * Task 10.6: Penalty için property test yaz
 * 
 * Tests the following properties:
 * - Property 48: Penalty Bahis Limitleri
 * - Property 49: Penalty Provably Fair Hash
 * - Property 50: Penalty Gol Koşulu
 * - Property 51: Penalty İlk Kazanç Multiplier
 * - Property 52: Penalty Combo Multiplier Progression
 * 
 * **Validates: Requirements 8.3-8.12, 8.16**
 */

// ============================================================================
// Helper Types and Mock Functions
// ============================================================================

interface PenaltyBetValidation {
  betAmount: number;
  isValid: boolean;
  errorMessage?: string;
}

/**
 * Mock function to validate penalty bet limits
 * Property 48: Minimum 25 coins, maximum 2,000 coins
 */
function validatePenaltyBet(betAmount: number): PenaltyBetValidation {
  const minBet = 25; // Requirement 8.3
  const maxBet = 2000; // Requirement 8.4
  
  if (betAmount < minBet) {
    return {
      betAmount,
      isValid: false,
      errorMessage: `Minimum bahis ${minBet} coin olmalıdır`,
    };
  }
  
  if (betAmount > maxBet) {
    return {
      betAmount,
      isValid: false,
      errorMessage: `Maximum bahis ${maxBet} coin olmalıdır`,
    };
  }
  
  return {
    betAmount,
    isValid: true,
  };
}

// ============================================================================
// Property 48: Penalty Bahis Limitleri
// ============================================================================

describe('Property 48: Penalty Bahis Limitleri (Requirements 8.3, 8.4)', () => {
  it('should enforce minimum bet of 25 coins', () => {
    /**
     * **Validates: Requirements 8.3**
     * 
     * Property: For every penalty round, the platform must enforce a minimum
     * bet of 25 coins.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 24 }), // Below minimum
        (betAmount) => {
          const result = validatePenaltyBet(betAmount);
          
          // Bet must be rejected
          expect(result.isValid).toBe(false);
          expect(result.errorMessage).toContain('Minimum bahis');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should enforce maximum bet of 2,000 coins', () => {
    /**
     * **Validates: Requirements 8.4**
     * 
     * Property: For every penalty round, the platform must enforce a maximum
     * bet of 2,000 coins.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 2001, max: 10000 }), // Above maximum
        (betAmount) => {
          const result = validatePenaltyBet(betAmount);
          
          // Bet must be rejected
          expect(result.isValid).toBe(false);
          expect(result.errorMessage).toContain('Maximum bahis');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should accept valid bets between 25 and 2,000 coins', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        (betAmount) => {
          const result = validatePenaltyBet(betAmount);
          
          // Bet must be accepted
          expect(result.isValid).toBe(true);
          expect(result.errorMessage).toBeUndefined();
          expect(result.betAmount).toBe(betAmount);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly validate boundary values', () => {
    // Minimum boundary
    const minResult = validatePenaltyBet(25);
    expect(minResult.isValid).toBe(true);
    
    // Maximum boundary
    const maxResult = validatePenaltyBet(2000);
    expect(maxResult.isValid).toBe(true);
    
    // Just below minimum
    const belowMinResult = validatePenaltyBet(24);
    expect(belowMinResult.isValid).toBe(false);
    
    // Just above maximum
    const aboveMaxResult = validatePenaltyBet(2001);
    expect(aboveMaxResult.isValid).toBe(false);
  });

  it('should use isValidPenaltyBet function correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        (betAmount) => {
          // Test the actual function from penalty.ts
          expect(isValidPenaltyBet(betAmount)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject invalid bets using isValidPenaltyBet', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.integer({ min: 1, max: 24 }),
          fc.integer({ min: 2001, max: 10000 })
        ),
        (betAmount) => {
          expect(isValidPenaltyBet(betAmount)).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 49: Penalty Provably Fair Hash
// ============================================================================

describe('Property 49: Penalty Provably Fair Hash (Requirements 8.5, 8.6, 8.16)', () => {
  it('should generate system choice before user action and hash it', () => {
    /**
     * **Validates: Requirements 8.5, 8.6, 8.16**
     * 
     * Property: For every penalty round, the platform must determine system
     * choice before user action and hash the choice for verification.
     */
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (mode) => {
          const round = generatePenaltyRound(mode);
          
          // System choice must be valid direction (0-4)
          expect(round.systemChoice).toBeGreaterThanOrEqual(0);
          expect(round.systemChoice).toBeLessThanOrEqual(4);
          expect(isValidDirection(round.systemChoice)).toBe(true);
          
          // Server seed must be generated
          expect(round.serverSeed).toBeDefined();
          expect(typeof round.serverSeed).toBe('string');
          expect(round.serverSeed.length).toBeGreaterThan(0);
          
          // Server hash must be generated
          expect(round.serverHash).toBeDefined();
          expect(typeof round.serverHash).toBe('string');
          expect(round.serverHash.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should allow hash verification after round completes', () => {
    /**
     * **Validates: Requirements 8.5, 8.6, 8.16**
     * 
     * Property: After round completes, the hash must be verifiable using
     * the revealed server seed and system choice.
     */
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (mode) => {
          const round = generatePenaltyRound(mode);
          
          // Verify the hash matches
          const isValid = verifyPenaltyResult(
            round.serverSeed,
            round.systemChoice,
            round.serverHash
          );
          
          expect(isValid).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should fail verification with tampered system choice', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        fc.integer({ min: 0, max: 4 }),
        (mode, tamperedChoice) => {
          const round = generatePenaltyRound(mode);
          
          // If tampered choice is different from original
          if (tamperedChoice !== round.systemChoice) {
            const isValid = verifyPenaltyResult(
              round.serverSeed,
              tamperedChoice as PenaltyDirection,
              round.serverHash
            );
            
            // Verification must fail
            expect(isValid).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should generate unique hashes for different rounds', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (mode) => {
          const round1 = generatePenaltyRound(mode);
          const round2 = generatePenaltyRound(mode);
          
          // Different rounds should have different seeds and hashes
          // (extremely unlikely to be the same with random generation)
          expect(round1.serverSeed).not.toBe(round2.serverSeed);
          expect(round1.serverHash).not.toBe(round2.serverHash);
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should maintain hash integrity across all valid directions', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (mode) => {
          // Generate multiple rounds and verify all
          for (let i = 0; i < 5; i++) {
            const round = generatePenaltyRound(mode);
            
            // Each round must be verifiable
            const isValid = verifyPenaltyResult(
              round.serverSeed,
              round.systemChoice,
              round.serverHash
            );
            
            expect(isValid).toBe(true);
          }
        }
      ),
      { numRuns: 50 }
    );
  });
});

// ============================================================================
// Property 50: Penalty Gol Koşulu
// ============================================================================

describe('Property 50: Penalty Gol Koşulu (Requirements 8.7, 8.8)', () => {
  it('should result in goal when shooter and keeper choose different directions', () => {
    /**
     * **Validates: Requirements 8.7**
     * 
     * Property: For every penalty round, when shooter and keeper choose
     * different directions, the result must be a goal.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        fc.integer({ min: 0, max: 4 }),
        (shooterChoice, keeperChoice) => {
          const isGoal = isPenaltyGoal(
            shooterChoice as PenaltyDirection,
            keeperChoice as PenaltyDirection
          );
          
          if (shooterChoice !== keeperChoice) {
            // Different directions = goal
            expect(isGoal).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should result in save when shooter and keeper choose same direction', () => {
    /**
     * **Validates: Requirements 8.8**
     * 
     * Property: For every penalty round, when shooter and keeper choose
     * the same direction, the result must be a save.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        (direction) => {
          const isGoal = isPenaltyGoal(
            direction as PenaltyDirection,
            direction as PenaltyDirection
          );
          
          // Same direction = save (not a goal)
          expect(isGoal).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should be deterministic for same input', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        fc.integer({ min: 0, max: 4 }),
        (shooterChoice, keeperChoice) => {
          const result1 = isPenaltyGoal(
            shooterChoice as PenaltyDirection,
            keeperChoice as PenaltyDirection
          );
          const result2 = isPenaltyGoal(
            shooterChoice as PenaltyDirection,
            keeperChoice as PenaltyDirection
          );
          
          // Same inputs must produce same result
          expect(result1).toBe(result2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should cover all possible direction combinations', () => {
    // Test all 25 combinations (5x5)
    for (let shooter = 0; shooter <= 4; shooter++) {
      for (let keeper = 0; keeper <= 4; keeper++) {
        const isGoal = isPenaltyGoal(
          shooter as PenaltyDirection,
          keeper as PenaltyDirection
        );
        
        if (shooter === keeper) {
          expect(isGoal).toBe(false); // Save
        } else {
          expect(isGoal).toBe(true); // Goal
        }
      }
    }
  });

  it('should have symmetric behavior regardless of mode', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        fc.integer({ min: 0, max: 4 }),
        (choice1, choice2) => {
          // Result should be same regardless of which is shooter/keeper
          const result1 = isPenaltyGoal(
            choice1 as PenaltyDirection,
            choice2 as PenaltyDirection
          );
          const result2 = isPenaltyGoal(
            choice2 as PenaltyDirection,
            choice1 as PenaltyDirection
          );
          
          // Swapping shooter/keeper should give same result
          expect(result1).toBe(result2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 51: Penalty İlk Kazanç Multiplier
// ============================================================================

describe('Property 51: Penalty İlk Kazanç Multiplier (Requirement 8.9)', () => {
  it('should apply 1.9x multiplier for first win', () => {
    /**
     * **Validates: Requirements 8.9**
     * 
     * Property: For every first winning penalty round, the platform must
     * apply a 1.9x multiplier.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        (betAmount) => {
          const comboCount = 0; // First win (no previous combo)
          const multiplier = calculatePenaltyMultiplier(comboCount);
          
          // First win must be 1.9x
          expect(multiplier).toBe(1.9);
          
          // Calculate payout
          const payout = calculatePenaltyPayout(betAmount, comboCount, true);
          const expectedPayout = Math.floor(betAmount * 1.9);
          
          expect(payout).toBe(expectedPayout);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return 0 payout for loss regardless of combo', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.integer({ min: 0, max: 10 }),
        (betAmount, comboCount) => {
          const payout = calculatePenaltyPayout(betAmount, comboCount, false);
          
          // Loss must result in 0 payout
          expect(payout).toBe(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should calculate first win payout correctly for all valid bets', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        (betAmount) => {
          const payout = calculatePenaltyPayout(betAmount, 0, true);
          
          // Payout must be bet * 1.9 (floored)
          expect(payout).toBe(Math.floor(betAmount * 1.9));
          
          // Payout must be positive
          expect(payout).toBeGreaterThan(0);
          
          // Payout must be less than 2x bet (since 1.9x)
          expect(payout).toBeLessThan(betAmount * 2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle boundary bet amounts correctly', () => {
    // Minimum bet
    const minPayout = calculatePenaltyPayout(25, 0, true);
    expect(minPayout).toBe(Math.floor(25 * 1.9)); // 47
    
    // Maximum bet
    const maxPayout = calculatePenaltyPayout(2000, 0, true);
    expect(maxPayout).toBe(Math.floor(2000 * 1.9)); // 3800
  });
});

// ============================================================================
// Property 52: Penalty Combo Multiplier Progression
// ============================================================================

describe('Property 52: Penalty Combo Multiplier Progression (Requirements 8.10, 8.11)', () => {
  it('should increase multiplier for consecutive wins', () => {
    /**
     * **Validates: Requirements 8.10, 8.11**
     * 
     * Property: For every consecutive winning penalty round, the platform
     * must increase the multiplier (2.0x for 2nd, 2.2x for 3rd, 2.5x for 4th,
     * 3.0x for 5th) and cap at 3.5x for 6+ consecutive wins.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10 }),
        (comboCount) => {
          const multiplier = calculatePenaltyMultiplier(comboCount);
          
          // Verify multiplier progression
          if (comboCount === 0) {
            expect(multiplier).toBe(1.9); // First win
          } else if (comboCount === 1) {
            expect(multiplier).toBe(2.0); // 2nd consecutive
          } else if (comboCount === 2) {
            expect(multiplier).toBe(2.2); // 3rd consecutive
          } else if (comboCount === 3) {
            expect(multiplier).toBe(2.5); // 4th consecutive
          } else if (comboCount === 4) {
            expect(multiplier).toBe(3.0); // 5th consecutive
          } else {
            expect(multiplier).toBe(3.5); // 6+ consecutive (capped)
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should cap multiplier at 3.5x for 6 or more consecutive wins', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 5, max: 100 }),
        (comboCount) => {
          const multiplier = calculatePenaltyMultiplier(comboCount);
          
          // All combos 5+ must be capped at 3.5x
          expect(multiplier).toBe(3.5);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should calculate correct payout for each combo level', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.integer({ min: 0, max: 10 }),
        (betAmount, comboCount) => {
          const payout = calculatePenaltyPayout(betAmount, comboCount, true);
          const multiplier = calculatePenaltyMultiplier(comboCount);
          const expectedPayout = Math.floor(betAmount * multiplier);
          
          expect(payout).toBe(expectedPayout);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should have monotonically increasing multipliers up to cap', () => {
    const multipliers = [];
    for (let combo = 0; combo <= 10; combo++) {
      multipliers.push(calculatePenaltyMultiplier(combo));
    }
    
    // Check progression: 1.9, 2.0, 2.2, 2.5, 3.0, 3.5, 3.5, ...
    expect(multipliers[0]).toBe(1.9);
    expect(multipliers[1]).toBe(2.0);
    expect(multipliers[2]).toBe(2.2);
    expect(multipliers[3]).toBe(2.5);
    expect(multipliers[4]).toBe(3.0);
    expect(multipliers[5]).toBe(3.5);
    expect(multipliers[6]).toBe(3.5);
    expect(multipliers[10]).toBe(3.5);
    
    // Verify monotonic increase until cap
    for (let i = 0; i < 5; i++) {
      expect(multipliers[i + 1]).toBeGreaterThanOrEqual(multipliers[i]);
    }
    
    // After cap, all should be equal
    for (let i = 5; i < multipliers.length; i++) {
      expect(multipliers[i]).toBe(3.5);
    }
  });

  it('should scale payout proportionally with bet amount at each combo level', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 1000 }),
        fc.integer({ min: 0, max: 10 }),
        (betAmount, comboCount) => {
          const payout1 = calculatePenaltyPayout(betAmount, comboCount, true);
          const payout2 = calculatePenaltyPayout(betAmount * 2, comboCount, true);
          
          // Doubling bet should approximately double payout
          // (with floor rounding, might be slightly different)
          expect(payout2).toBeGreaterThanOrEqual(payout1 * 2 - 1);
          expect(payout2).toBeLessThanOrEqual(payout1 * 2 + 1);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle all combo levels correctly with various bet amounts', () => {
    const testCases = [
      { combo: 0, expectedMultiplier: 1.9 },
      { combo: 1, expectedMultiplier: 2.0 },
      { combo: 2, expectedMultiplier: 2.2 },
      { combo: 3, expectedMultiplier: 2.5 },
      { combo: 4, expectedMultiplier: 3.0 },
      { combo: 5, expectedMultiplier: 3.5 },
      { combo: 10, expectedMultiplier: 3.5 },
    ];
    
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        (betAmount) => {
          testCases.forEach(({ combo, expectedMultiplier }) => {
            const payout = calculatePenaltyPayout(betAmount, combo, true);
            const expectedPayout = Math.floor(betAmount * expectedMultiplier);
            expect(payout).toBe(expectedPayout);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Combined Properties: Complete Penalty System Flow
// ============================================================================

describe('Combined Properties: Complete Penalty System', () => {
  it('should maintain penalty system integrity across various scenarios', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.integer({ min: 0, max: 4 }),
        fc.integer({ min: 0, max: 4 }),
        fc.integer({ min: 0, max: 10 }),
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (betAmount, playerChoice, systemChoice, comboCount, mode) => {
          // Property 48: Validate bet limits
          expect(isValidPenaltyBet(betAmount)).toBe(true);
          
          // Property 49: Generate round with hash
          const round = generatePenaltyRound(mode);
          expect(verifyPenaltyResult(round.serverSeed, round.systemChoice, round.serverHash)).toBe(true);
          
          // Property 50: Determine goal/save
          const isGoal = isPenaltyGoal(
            playerChoice as PenaltyDirection,
            systemChoice as PenaltyDirection
          );
          expect(isGoal).toBe(playerChoice !== systemChoice);
          
          // Property 51 & 52: Calculate payout with correct multiplier
          const payout = calculatePenaltyPayout(betAmount, comboCount, isGoal);
          
          if (isGoal) {
            const multiplier = calculatePenaltyMultiplier(comboCount);
            const expectedPayout = Math.floor(betAmount * multiplier);
            expect(payout).toBe(expectedPayout);
            expect(payout).toBeGreaterThan(0);
          } else {
            expect(payout).toBe(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle complete game flow from bet to payout', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (betAmount, mode) => {
          // Step 1: Validate bet
          const betValidation = validatePenaltyBet(betAmount);
          expect(betValidation.isValid).toBe(true);
          
          // Step 2: Generate round with Provably Fair hash
          const round = generatePenaltyRound(mode);
          expect(round.systemChoice).toBeGreaterThanOrEqual(0);
          expect(round.systemChoice).toBeLessThanOrEqual(4);
          
          // Step 3: Verify hash
          const hashValid = verifyPenaltyResult(
            round.serverSeed,
            round.systemChoice,
            round.serverHash
          );
          expect(hashValid).toBe(true);
          
          // Step 4: Simulate player choice and determine outcome
          const playerChoice = Math.floor(Math.random() * 5) as PenaltyDirection;
          const isGoal = isPenaltyGoal(
            mode === 'shooter' ? playerChoice : round.systemChoice,
            mode === 'shooter' ? round.systemChoice : playerChoice
          );
          
          // Step 5: Calculate payout (assuming first win for simplicity)
          const comboCount = 0;
          const payout = calculatePenaltyPayout(betAmount, comboCount, isGoal);
          
          if (isGoal) {
            expect(payout).toBe(Math.floor(betAmount * 1.9));
          } else {
            expect(payout).toBe(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly handle combo progression over multiple rounds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.array(fc.boolean(), { minLength: 1, maxLength: 10 }),
        (betAmount, winSequence) => {
          let currentCombo = 0;
          
          winSequence.forEach((isWin) => {
            if (isWin) {
              // Calculate payout for current combo
              const payout = calculatePenaltyPayout(betAmount, currentCombo, true);
              const multiplier = calculatePenaltyMultiplier(currentCombo);
              const expectedPayout = Math.floor(betAmount * multiplier);
              
              expect(payout).toBe(expectedPayout);
              
              // Increment combo for next win
              currentCombo++;
            } else {
              // Loss resets combo
              const payout = calculatePenaltyPayout(betAmount, currentCombo, false);
              expect(payout).toBe(0);
              
              // Reset combo (would happen in actual game logic)
              currentCombo = 0;
            }
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain fairness with Provably Fair system', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        fc.integer({ min: 1, max: 20 }),
        (mode, roundCount) => {
          const rounds = [];
          
          // Generate multiple rounds
          for (let i = 0; i < roundCount; i++) {
            const round = generatePenaltyRound(mode);
            rounds.push(round);
            
            // Each round must be verifiable
            const isValid = verifyPenaltyResult(
              round.serverSeed,
              round.systemChoice,
              round.serverHash
            );
            expect(isValid).toBe(true);
          }
          
          // All rounds should have unique seeds (extremely high probability)
          const seeds = rounds.map(r => r.serverSeed);
          const uniqueSeeds = new Set(seeds);
          expect(uniqueSeeds.size).toBe(seeds.length);
          
          // System choices should be distributed across all directions
          const choices = rounds.map(r => r.systemChoice);
          expect(choices.every(c => c >= 0 && c <= 4)).toBe(true);
        }
      ),
      { numRuns: 50 }
    );
  });
});

// ============================================================================
// Edge Cases and Boundary Tests
// ============================================================================

describe('Penalty System Edge Cases', () => {
  it('should handle exact bet limit boundaries', () => {
    // Exact minimum
    const minResult = validatePenaltyBet(25);
    expect(minResult.isValid).toBe(true);
    expect(isValidPenaltyBet(25)).toBe(true);
    
    // Exact maximum
    const maxResult = validatePenaltyBet(2000);
    expect(maxResult.isValid).toBe(true);
    expect(isValidPenaltyBet(2000)).toBe(true);
  });

  it('should handle zero and negative bets correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1000, max: 0 }),
        (betAmount) => {
          const result = validatePenaltyBet(betAmount);
          expect(result.isValid).toBe(false);
          expect(isValidPenaltyBet(betAmount)).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle very large bet amounts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10000, max: 1000000 }),
        (betAmount) => {
          const result = validatePenaltyBet(betAmount);
          expect(result.isValid).toBe(false);
          expect(result.errorMessage).toContain('Maximum bahis');
          expect(isValidPenaltyBet(betAmount)).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle all valid direction values', () => {
    for (let direction = 0; direction <= 4; direction++) {
      expect(isValidDirection(direction)).toBe(true);
    }
    
    // Invalid directions
    expect(isValidDirection(-1)).toBe(false);
    expect(isValidDirection(5)).toBe(false);
    expect(isValidDirection(10)).toBe(false);
  });

  it('should handle payout rounding correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.integer({ min: 0, max: 10 }),
        (betAmount, comboCount) => {
          const payout = calculatePenaltyPayout(betAmount, comboCount, true);
          
          // Payout must be integer (floored)
          expect(Number.isInteger(payout)).toBe(true);
          
          // Payout must match floor of bet * multiplier
          const multiplier = calculatePenaltyMultiplier(comboCount);
          expect(payout).toBe(Math.floor(betAmount * multiplier));
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle maximum combo payout correctly', () => {
    // Maximum bet with maximum combo (3.5x)
    const maxBet = 2000;
    const maxCombo = 10; // 6+ combo
    const payout = calculatePenaltyPayout(maxBet, maxCombo, true);
    
    expect(payout).toBe(Math.floor(maxBet * 3.5)); // 7000
    expect(payout).toBe(7000);
  });

  it('should handle minimum bet with all combo levels', () => {
    const minBet = 25;
    
    const payouts = [
      calculatePenaltyPayout(minBet, 0, true), // 1.9x = 47
      calculatePenaltyPayout(minBet, 1, true), // 2.0x = 50
      calculatePenaltyPayout(minBet, 2, true), // 2.2x = 55
      calculatePenaltyPayout(minBet, 3, true), // 2.5x = 62
      calculatePenaltyPayout(minBet, 4, true), // 3.0x = 75
      calculatePenaltyPayout(minBet, 5, true), // 3.5x = 87
    ];
    
    expect(payouts[0]).toBe(47);
    expect(payouts[1]).toBe(50);
    expect(payouts[2]).toBe(55);
    expect(payouts[3]).toBe(62);
    expect(payouts[4]).toBe(75);
    expect(payouts[5]).toBe(87);
    
    // All payouts should be positive
    payouts.forEach(payout => {
      expect(payout).toBeGreaterThan(0);
    });
  });

  it('should maintain consistency across repeated calls', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 25, max: 2000 }),
        fc.integer({ min: 0, max: 10 }),
        fc.boolean(),
        (betAmount, comboCount, isGoal) => {
          const payout1 = calculatePenaltyPayout(betAmount, comboCount, isGoal);
          const payout2 = calculatePenaltyPayout(betAmount, comboCount, isGoal);
          
          // Same inputs must produce same output
          expect(payout1).toBe(payout2);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle hash verification edge cases', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        (mode) => {
          const round = generatePenaltyRound(mode);
          
          // Valid verification
          expect(verifyPenaltyResult(round.serverSeed, round.systemChoice, round.serverHash)).toBe(true);
          
          // Invalid seed
          expect(verifyPenaltyResult('invalid_seed', round.systemChoice, round.serverHash)).toBe(false);
          
          // Invalid hash
          expect(verifyPenaltyResult(round.serverSeed, round.systemChoice, 'invalid_hash')).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should generate valid system choices across many rounds', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<PenaltyMode>('shooter', 'keeper'),
        fc.integer({ min: 10, max: 100 }),
        (mode, roundCount) => {
          const choices: number[] = [];
          
          for (let i = 0; i < roundCount; i++) {
            const round = generatePenaltyRound(mode);
            choices.push(round.systemChoice);
            
            // Each choice must be valid
            expect(round.systemChoice).toBeGreaterThanOrEqual(0);
            expect(round.systemChoice).toBeLessThanOrEqual(4);
          }
          
          // Should have some variety in choices (not all the same)
          const uniqueChoices = new Set(choices);
          // With enough rounds, we should see multiple different choices
          if (roundCount >= 20) {
            expect(uniqueChoices.size).toBeGreaterThan(1);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should handle all possible goal/save combinations', () => {
    // Test all 25 combinations (5 shooter x 5 keeper)
    let goalCount = 0;
    let saveCount = 0;
    
    for (let shooter = 0; shooter <= 4; shooter++) {
      for (let keeper = 0; keeper <= 4; keeper++) {
        const isGoal = isPenaltyGoal(
          shooter as PenaltyDirection,
          keeper as PenaltyDirection
        );
        
        if (isGoal) {
          goalCount++;
        } else {
          saveCount++;
        }
      }
    }
    
    // Should have 20 goals (different directions) and 5 saves (same direction)
    expect(goalCount).toBe(20);
    expect(saveCount).toBe(5);
  });

  it('should calculate correct multiplier for negative combo counts', () => {
    // Edge case: negative combo (shouldn't happen in practice, but test robustness)
    const multiplier = calculatePenaltyMultiplier(-1);
    expect(multiplier).toBe(1.9); // Should default to first win
  });

  it('should handle fractional bet amounts correctly', () => {
    // Although bets should be integers, test that floor works correctly
    const payout1 = calculatePenaltyPayout(100.5, 0, true);
    const payout2 = calculatePenaltyPayout(100, 0, true);
    
    // Both should produce same result due to floor operation
    expect(Math.floor(payout1)).toBe(Math.floor(payout2));
  });
});
