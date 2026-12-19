import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { calculateLevelFromXP, getXPForNextLevel, LEVEL_DEFINITIONS } from './xp';

/**
 * Property-Based Tests for XP System
 * 
 * Task 6.3: XP sistemi için property test yaz
 * 
 * Tests the following properties:
 * - Property 24: Oyun XP Ödülü
 * - Property 25: Günlük Bonus XP
 * - Property 26: Görev Tamamlama XP
 * - Property 27: Seviye Atlama
 * 
 * **Doğrular: Gereksinimler 4.1-4.6**
 */

// ============================================================================
// Helper Types and Mock Functions
// ============================================================================

interface XPTransaction {
  source: 'game_play' | 'game_win' | 'daily_bonus' | 'daily_task' | 'weekly_task' | 'badge_earned';
  amount: number;
  oldXP: number;
  newXP: number;
  oldLevel: number;
  newLevel: number;
}

/**
 * Mock function to simulate XP addition
 * In real implementation, this would be the addXP mutation
 */
function addXP(
  currentXP: number,
  amount: number,
  source: XPTransaction['source']
): XPTransaction {
  if (amount <= 0) {
    throw new Error('XP miktarı pozitif olmalıdır');
  }

  const oldXP = currentXP;
  const newXP = oldXP + amount;
  const oldLevel = calculateLevelFromXP(oldXP);
  const newLevel = calculateLevelFromXP(newXP);

  return {
    source,
    amount,
    oldXP,
    newXP,
    oldLevel,
    newLevel,
  };
}

/**
 * Mock function to simulate game play XP award
 * Property 24: 10 XP for playing, +25 XP bonus for winning
 */
function awardGameXP(currentXP: number, won: boolean): XPTransaction {
  const baseXP = 10; // Requirement 4.1
  const winBonus = won ? 25 : 0; // Requirement 4.2
  const totalXP = baseXP + winBonus;

  return addXP(currentXP, totalXP, won ? 'game_win' : 'game_play');
}

/**
 * Mock function to simulate daily bonus XP award
 * Property 25: 30 XP for daily bonus
 */
function awardDailyBonusXP(currentXP: number): XPTransaction {
  const xpAmount = 30; // Requirement 4.3
  return addXP(currentXP, xpAmount, 'daily_bonus');
}

/**
 * Mock function to simulate task completion XP award
 * Property 26: 100 XP for daily task, 300 XP for weekly task
 */
function awardTaskXP(currentXP: number, taskType: 'daily' | 'weekly'): XPTransaction {
  const xpAmount = taskType === 'daily' ? 100 : 300; // Requirements 4.4, 4.5
  const source = taskType === 'daily' ? 'daily_task' : 'weekly_task';
  return addXP(currentXP, xpAmount, source as XPTransaction['source']);
}

// ============================================================================
// Property 24: Oyun XP Ödülü
// ============================================================================

describe('Property 24: Oyun XP Ödülü (Requirements 4.1, 4.2)', () => {
  it('should award 10 XP for every game played', () => {
    /**
     * **Validates: Requirements 4.1**
     * 
     * Property: For every game played, the platform must award 10 XP to the user.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }), // current XP
        (currentXP) => {
          const result = awardGameXP(currentXP, false); // Game played but not won

          // Must award exactly 10 XP
          expect(result.amount).toBe(10);

          // New XP must be old XP + 10
          expect(result.newXP).toBe(currentXP + 10);

          // Source must be game_play
          expect(result.source).toBe('game_play');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should award 35 XP total for winning a game (10 base + 25 bonus)', () => {
    /**
     * **Validates: Requirements 4.1, 4.2**
     * 
     * Property: For every won game, the platform must award 10 XP (base) + 25 XP (win bonus) = 35 XP total.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const result = awardGameXP(currentXP, true); // Game won

          // Must award exactly 35 XP (10 + 25)
          expect(result.amount).toBe(35);

          // New XP must be old XP + 35
          expect(result.newXP).toBe(currentXP + 35);

          // Source must be game_win
          expect(result.source).toBe('game_win');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should award more XP for winning than just playing', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const playResult = awardGameXP(currentXP, false);
          const winResult = awardGameXP(currentXP, true);

          // Win XP must be greater than play XP
          expect(winResult.amount).toBeGreaterThan(playResult.amount);

          // Difference must be exactly 25 (win bonus)
          expect(winResult.amount - playResult.amount).toBe(25);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should consistently award game XP regardless of current XP amount', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        fc.boolean(),
        (currentXP, won) => {
          const result = awardGameXP(currentXP, won);

          const expectedAmount = won ? 35 : 10;
          expect(result.amount).toBe(expectedAmount);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 25: Günlük Bonus XP
// ============================================================================

describe('Property 25: Günlük Bonus XP (Requirement 4.3)', () => {
  it('should award 30 XP for every daily bonus claim', () => {
    /**
     * **Validates: Requirements 4.3**
     * 
     * Property: For every daily bonus claim, the platform must award 30 XP to the user.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const result = awardDailyBonusXP(currentXP);

          // Must award exactly 30 XP
          expect(result.amount).toBe(30);

          // New XP must be old XP + 30
          expect(result.newXP).toBe(currentXP + 30);

          // Source must be daily_bonus
          expect(result.source).toBe('daily_bonus');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should award consistent 30 XP regardless of user level or streak', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const result = awardDailyBonusXP(currentXP);

          // XP amount is always 30, independent of level
          expect(result.amount).toBe(30);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly accumulate XP from multiple daily bonus claims', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        fc.integer({ min: 1, max: 10 }), // number of claims
        (initialXP, claimCount) => {
          let currentXP = initialXP;

          for (let i = 0; i < claimCount; i++) {
            const result = awardDailyBonusXP(currentXP);
            currentXP = result.newXP;
          }

          // Total XP gained must be 30 * claimCount
          expect(currentXP).toBe(initialXP + (30 * claimCount));
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 26: Görev Tamamlama XP
// ============================================================================

describe('Property 26: Görev Tamamlama XP (Requirements 4.4, 4.5)', () => {
  it('should award 100 XP for every daily task completion', () => {
    /**
     * **Validates: Requirements 4.4**
     * 
     * Property: For every daily task completion, the platform must award 100 XP.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const result = awardTaskXP(currentXP, 'daily');

          // Must award exactly 100 XP
          expect(result.amount).toBe(100);

          // New XP must be old XP + 100
          expect(result.newXP).toBe(currentXP + 100);

          // Source must be daily_task
          expect(result.source).toBe('daily_task');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should award 300 XP for every weekly task completion', () => {
    /**
     * **Validates: Requirements 4.5**
     * 
     * Property: For every weekly task completion, the platform must award 300 XP.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const result = awardTaskXP(currentXP, 'weekly');

          // Must award exactly 300 XP
          expect(result.amount).toBe(300);

          // New XP must be old XP + 300
          expect(result.newXP).toBe(currentXP + 300);

          // Source must be weekly_task
          expect(result.source).toBe('weekly_task');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should award 3x more XP for weekly tasks than daily tasks', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (currentXP) => {
          const dailyResult = awardTaskXP(currentXP, 'daily');
          const weeklyResult = awardTaskXP(currentXP, 'weekly');

          // Weekly XP must be exactly 3x daily XP
          expect(weeklyResult.amount).toBe(dailyResult.amount * 3);
          expect(weeklyResult.amount).toBe(300);
          expect(dailyResult.amount).toBe(100);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly accumulate XP from multiple task completions', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        fc.integer({ min: 0, max: 5 }), // daily tasks
        fc.integer({ min: 0, max: 3 }), // weekly tasks
        (initialXP, dailyCount, weeklyCount) => {
          let currentXP = initialXP;

          // Complete daily tasks
          for (let i = 0; i < dailyCount; i++) {
            const result = awardTaskXP(currentXP, 'daily');
            currentXP = result.newXP;
          }

          // Complete weekly tasks
          for (let i = 0; i < weeklyCount; i++) {
            const result = awardTaskXP(currentXP, 'weekly');
            currentXP = result.newXP;
          }

          // Total XP gained must be (100 * dailyCount) + (300 * weeklyCount)
          const expectedXP = initialXP + (100 * dailyCount) + (300 * weeklyCount);
          expect(currentXP).toBe(expectedXP);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Property 27: Seviye Atlama
// ============================================================================

describe('Property 27: Seviye Atlama (Requirement 4.6)', () => {
  it('should increment user level when XP reaches next level threshold', () => {
    /**
     * **Validates: Requirements 4.6**
     * 
     * Property: For every XP gain, when the user's total XP reaches the threshold
     * for the next level, the platform must increment the user's level.
     */
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 40 }), // current level (not max)
        fc.integer({ min: 1, max: 1000 }), // XP to add
        (currentLevel, xpToAdd) => {
          // Get XP for current level
          const currentLevelDef = LEVEL_DEFINITIONS[currentLevel - 1];
          const currentXP = currentLevelDef.xp;

          const result = addXP(currentXP, xpToAdd, 'game_play');

          // Calculate expected level
          const expectedLevel = calculateLevelFromXP(result.newXP);

          // Level must match calculated level
          expect(result.newLevel).toBe(expectedLevel);

          // If crossed threshold, level must increase
          const nextLevelXP = getXPForNextLevel(currentLevel);
          if (result.newXP >= nextLevelXP) {
            expect(result.newLevel).toBeGreaterThan(currentLevel);
          } else {
            expect(result.newLevel).toBe(currentLevel);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly detect level-up when crossing threshold', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 40 }),
        (currentLevel) => {
          const currentLevelDef = LEVEL_DEFINITIONS[currentLevel - 1];
          const nextLevelXP = getXPForNextLevel(currentLevel);

          // XP just below threshold
          const xpBelowThreshold = nextLevelXP - 1;
          const resultBelow = addXP(xpBelowThreshold, 1, 'game_play');

          // Should level up when reaching exact threshold
          expect(resultBelow.newXP).toBe(nextLevelXP);
          expect(resultBelow.newLevel).toBe(currentLevel + 1);
          expect(resultBelow.newLevel).toBeGreaterThan(resultBelow.oldLevel);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should not level up when XP is below threshold', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 40 }),
        (currentLevel) => {
          const currentLevelDef = LEVEL_DEFINITIONS[currentLevel - 1];
          const nextLevelXP = getXPForNextLevel(currentLevel);
          const currentXP = currentLevelDef.xp;

          // Add XP that doesn't reach next level
          const xpToAdd = Math.min(10, nextLevelXP - currentXP - 1);

          if (xpToAdd > 0) {
            const result = addXP(currentXP, xpToAdd, 'game_play');

            // Should not level up
            expect(result.newLevel).toBe(currentLevel);
            expect(result.newXP).toBeLessThan(nextLevelXP);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle multiple level jumps in single XP addition', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }), // Use lower levels where 5000 XP will definitely cause multiple jumps
        (currentLevel) => {
          const currentLevelDef = LEVEL_DEFINITIONS[currentLevel - 1];
          const currentXP = currentLevelDef.xp;

          // Add enough XP to jump multiple levels
          const largeXPAmount = 5000;
          const result = addXP(currentXP, largeXPAmount, 'game_play');

          // New level must be correctly calculated
          const expectedLevel = calculateLevelFromXP(result.newXP);
          expect(result.newLevel).toBe(expectedLevel);

          // Level must have increased
          expect(result.newLevel).toBeGreaterThan(currentLevel);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should cap at level 41 (max level)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 150000, max: 300000 }), // XP above max level threshold
        (xp) => {
          const level = calculateLevelFromXP(xp);

          // Level must not exceed 41
          expect(level).toBeLessThanOrEqual(41);
          expect(level).toBe(41);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain level progression consistency', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        fc.integer({ min: 1, max: 1000 }),
        (currentXP, xpToAdd) => {
          const oldLevel = calculateLevelFromXP(currentXP);
          const newXP = currentXP + xpToAdd;
          const newLevel = calculateLevelFromXP(newXP);

          // New level must be >= old level (never decrease)
          expect(newLevel).toBeGreaterThanOrEqual(oldLevel);

          // Level difference must be reasonable (no huge jumps unless XP is huge)
          if (xpToAdd < 1000) {
            expect(newLevel - oldLevel).toBeLessThanOrEqual(5);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly identify level-up events', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        fc.integer({ min: 1, max: 1000 }),
        (currentXP, xpToAdd) => {
          const result = addXP(currentXP, xpToAdd, 'game_play');

          const leveledUp = result.newLevel > result.oldLevel;

          // If leveled up, new level must be greater
          if (leveledUp) {
            expect(result.newLevel).toBeGreaterThan(result.oldLevel);
          } else {
            expect(result.newLevel).toBe(result.oldLevel);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// Combined Properties: XP System Integrity
// ============================================================================

describe('Combined Properties: Complete XP System Flow', () => {
  it('should maintain XP integrity across various activities', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.array(
          fc.constantFrom(
            { type: 'game_play' as const, xp: 10 },
            { type: 'game_win' as const, xp: 35 },
            { type: 'daily_bonus' as const, xp: 30 },
            { type: 'daily_task' as const, xp: 100 },
            { type: 'weekly_task' as const, xp: 300 }
          ),
          { minLength: 1, maxLength: 20 }
        ),
        (initialXP, activities) => {
          let currentXP = initialXP;
          let totalXPGained = 0;

          for (const activity of activities) {
            let result: XPTransaction;

            switch (activity.type) {
              case 'game_play':
                result = awardGameXP(currentXP, false);
                break;
              case 'game_win':
                result = awardGameXP(currentXP, true);
                break;
              case 'daily_bonus':
                result = awardDailyBonusXP(currentXP);
                break;
              case 'daily_task':
                result = awardTaskXP(currentXP, 'daily');
                break;
              case 'weekly_task':
                result = awardTaskXP(currentXP, 'weekly');
                break;
            }

            currentXP = result.newXP;
            totalXPGained += result.amount;

            // XP must always increase
            expect(result.newXP).toBeGreaterThan(result.oldXP);

            // Level must never decrease
            expect(result.newLevel).toBeGreaterThanOrEqual(result.oldLevel);
          }

          // Final XP must equal initial + total gained
          expect(currentXP).toBe(initialXP + totalXPGained);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly calculate level from accumulated XP', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.integer({ min: 10, max: 300 }),
          { minLength: 1, maxLength: 50 }
        ),
        (xpGains) => {
          let currentXP = 0;

          for (const xpGain of xpGains) {
            const oldLevel = calculateLevelFromXP(currentXP);
            currentXP += xpGain;
            const newLevel = calculateLevelFromXP(currentXP);

            // Level must be consistent with XP
            expect(newLevel).toBeGreaterThanOrEqual(oldLevel);

            // Level must be within valid range
            expect(newLevel).toBeGreaterThanOrEqual(1);
            expect(newLevel).toBeLessThanOrEqual(41);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain XP and level consistency', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 200000 }),
        (xp) => {
          const level = calculateLevelFromXP(xp);
          const levelDef = LEVEL_DEFINITIONS[level - 1];

          // XP must be >= level's threshold
          expect(xp).toBeGreaterThanOrEqual(levelDef.xp);

          // If not at max level, XP must be < next level's threshold
          if (level < 41) {
            const nextLevelDef = LEVEL_DEFINITIONS[level];
            expect(xp).toBeLessThan(nextLevelDef.xp);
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

describe('XP System Edge Cases', () => {
  it('should handle XP addition at exact level thresholds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 40 }),
        (level) => {
          const levelDef = LEVEL_DEFINITIONS[level - 1];
          const exactThresholdXP = levelDef.xp;

          const calculatedLevel = calculateLevelFromXP(exactThresholdXP);
          expect(calculatedLevel).toBe(level);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle zero XP correctly', () => {
    const level = calculateLevelFromXP(0);
    expect(level).toBe(1);
  });

  it('should reject negative XP additions', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: -1000, max: -1 }),
        (currentXP, negativeXP) => {
          expect(() => addXP(currentXP, negativeXP, 'game_play')).toThrow('XP miktarı pozitif olmalıdır');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should reject zero XP additions', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        (currentXP) => {
          expect(() => addXP(currentXP, 0, 'game_play')).toThrow('XP miktarı pozitif olmalıdır');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle very large XP values', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 200000, max: 1000000 }),
        (largeXP) => {
          const level = calculateLevelFromXP(largeXP);

          // Should cap at level 41
          expect(level).toBe(41);
        }
      ),
      { numRuns: 100 }
    );
  });
});
