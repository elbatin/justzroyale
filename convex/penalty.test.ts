import { describe, it, expect } from 'vitest';
import {
  generatePenaltyRound,
  verifyPenaltyResult,
  isPenaltyGoal,
  calculatePenaltyMultiplier,
  calculatePenaltyPayout,
  isValidDirection,
  isValidPenaltyBet,
  sha256Hash,
  type PenaltyDirection,
} from './penalty';
import {
  applyOracleEye,
  applyIronFist,
  ironFistForcesWin,
  applyReflex,
  applyLuckyBag,
  calculatePayoutWithPowerUp,
  applyPowerUpEffect,
  isValidPowerUp,
  shouldRefreshPowerUps,
  POWER_UP_REFRESH_INTERVAL_MS,
} from './powerUp';

describe('Penalty Core Logic', () => {
  describe('generatePenaltyRound', () => {
    it('should generate a valid penalty round with hash', () => {
      const result = generatePenaltyRound('shooter');
      
      expect(result.systemChoice).toBeGreaterThanOrEqual(0);
      expect(result.systemChoice).toBeLessThanOrEqual(4);
      expect(result.serverSeed).toBeDefined();
      expect(result.serverSeed.length).toBeGreaterThan(0);
      expect(result.serverHash).toBeDefined();
      expect(result.serverHash.length).toBe(64); // SHA-256 produces 64 hex chars
    });

    it('should generate different seeds for multiple rounds', () => {
      const round1 = generatePenaltyRound('shooter');
      const round2 = generatePenaltyRound('shooter');
      
      expect(round1.serverSeed).not.toBe(round2.serverSeed);
    });

    it('should work for both shooter and keeper modes', () => {
      const shooterRound = generatePenaltyRound('shooter');
      const keeperRound = generatePenaltyRound('keeper');
      
      expect(shooterRound.systemChoice).toBeGreaterThanOrEqual(0);
      expect(keeperRound.systemChoice).toBeGreaterThanOrEqual(0);
    });
  });

  describe('verifyPenaltyResult', () => {
    it('should verify a valid penalty result', () => {
      const round = generatePenaltyRound('shooter');
      
      const isValid = verifyPenaltyResult(
        round.serverSeed,
        round.systemChoice,
        round.serverHash
      );
      
      expect(isValid).toBe(true);
    });

    it('should reject tampered system choice', () => {
      const round = generatePenaltyRound('shooter');
      
      // Try to verify with different choice
      const tamperedChoice = ((round.systemChoice + 1) % 5) as PenaltyDirection;
      const isValid = verifyPenaltyResult(
        round.serverSeed,
        tamperedChoice,
        round.serverHash
      );
      
      expect(isValid).toBe(false);
    });

    it('should reject tampered server seed', () => {
      const round = generatePenaltyRound('shooter');
      
      const isValid = verifyPenaltyResult(
        'tampered_seed',
        round.systemChoice,
        round.serverHash
      );
      
      expect(isValid).toBe(false);
    });
  });

  describe('isPenaltyGoal', () => {
    it('should return true when shooter and keeper choose different directions', () => {
      expect(isPenaltyGoal(0, 1)).toBe(true);
      expect(isPenaltyGoal(1, 2)).toBe(true);
      expect(isPenaltyGoal(2, 3)).toBe(true);
      expect(isPenaltyGoal(3, 4)).toBe(true);
      expect(isPenaltyGoal(4, 0)).toBe(true);
    });

    it('should return false when shooter and keeper choose same direction', () => {
      expect(isPenaltyGoal(0, 0)).toBe(false);
      expect(isPenaltyGoal(1, 1)).toBe(false);
      expect(isPenaltyGoal(2, 2)).toBe(false);
      expect(isPenaltyGoal(3, 3)).toBe(false);
      expect(isPenaltyGoal(4, 4)).toBe(false);
    });
  });

  describe('calculatePenaltyMultiplier', () => {
    it('should return 1.9x for first win (combo 0)', () => {
      expect(calculatePenaltyMultiplier(0)).toBe(1.9);
    });

    it('should return 2.0x for 2nd consecutive win (combo 1)', () => {
      expect(calculatePenaltyMultiplier(1)).toBe(2.0);
    });

    it('should return 2.2x for 3rd consecutive win (combo 2)', () => {
      expect(calculatePenaltyMultiplier(2)).toBe(2.2);
    });

    it('should return 2.5x for 4th consecutive win (combo 3)', () => {
      expect(calculatePenaltyMultiplier(3)).toBe(2.5);
    });

    it('should return 3.0x for 5th consecutive win (combo 4)', () => {
      expect(calculatePenaltyMultiplier(4)).toBe(3.0);
    });

    it('should cap at 3.5x for 6+ consecutive wins', () => {
      expect(calculatePenaltyMultiplier(5)).toBe(3.5);
      expect(calculatePenaltyMultiplier(6)).toBe(3.5);
      expect(calculatePenaltyMultiplier(10)).toBe(3.5);
      expect(calculatePenaltyMultiplier(100)).toBe(3.5);
    });

    it('should handle negative combo count', () => {
      expect(calculatePenaltyMultiplier(-1)).toBe(1.9);
      expect(calculatePenaltyMultiplier(-5)).toBe(1.9);
    });
  });

  describe('calculatePenaltyPayout', () => {
    it('should calculate correct payout for first win', () => {
      const payout = calculatePenaltyPayout(100, 0, true);
      expect(payout).toBe(190); // 100 * 1.9
    });

    it('should calculate correct payout for combo wins', () => {
      expect(calculatePenaltyPayout(100, 1, true)).toBe(200); // 100 * 2.0
      expect(calculatePenaltyPayout(100, 2, true)).toBe(220); // 100 * 2.2
      expect(calculatePenaltyPayout(100, 3, true)).toBe(250); // 100 * 2.5
      expect(calculatePenaltyPayout(100, 4, true)).toBe(300); // 100 * 3.0
      expect(calculatePenaltyPayout(100, 5, true)).toBe(350); // 100 * 3.5
    });

    it('should return 0 for loss (no goal)', () => {
      expect(calculatePenaltyPayout(100, 0, false)).toBe(0);
      expect(calculatePenaltyPayout(100, 5, false)).toBe(0);
    });

    it('should floor decimal results', () => {
      const payout = calculatePenaltyPayout(33, 0, true);
      expect(payout).toBe(62); // floor(33 * 1.9) = floor(62.7) = 62
    });

    it('should handle large bet amounts', () => {
      const payout = calculatePenaltyPayout(2000, 5, true);
      expect(payout).toBe(7000); // 2000 * 3.5
    });
  });

  describe('isValidDirection', () => {
    it('should accept valid directions (0-4)', () => {
      expect(isValidDirection(0)).toBe(true);
      expect(isValidDirection(1)).toBe(true);
      expect(isValidDirection(2)).toBe(true);
      expect(isValidDirection(3)).toBe(true);
      expect(isValidDirection(4)).toBe(true);
    });

    it('should reject invalid directions', () => {
      expect(isValidDirection(-1)).toBe(false);
      expect(isValidDirection(5)).toBe(false);
      expect(isValidDirection(10)).toBe(false);
    });

    it('should reject non-integer values', () => {
      expect(isValidDirection(1.5)).toBe(false);
      expect(isValidDirection(2.9)).toBe(false);
    });
  });

  describe('isValidPenaltyBet', () => {
    it('should accept valid bet amounts (25-2000)', () => {
      expect(isValidPenaltyBet(25)).toBe(true);
      expect(isValidPenaltyBet(100)).toBe(true);
      expect(isValidPenaltyBet(1000)).toBe(true);
      expect(isValidPenaltyBet(2000)).toBe(true);
    });

    it('should reject bet below minimum (25)', () => {
      expect(isValidPenaltyBet(24)).toBe(false);
      expect(isValidPenaltyBet(10)).toBe(false);
      expect(isValidPenaltyBet(0)).toBe(false);
    });

    it('should reject bet above maximum (2000)', () => {
      expect(isValidPenaltyBet(2001)).toBe(false);
      expect(isValidPenaltyBet(5000)).toBe(false);
      expect(isValidPenaltyBet(10000)).toBe(false);
    });

    it('should reject negative amounts', () => {
      expect(isValidPenaltyBet(-100)).toBe(false);
    });
  });

  describe('sha256Hash', () => {
    it('should produce consistent hash for same input', () => {
      const hash1 = sha256Hash('test123');
      const hash2 = sha256Hash('test123');
      
      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different inputs', () => {
      const hash1 = sha256Hash('test1');
      const hash2 = sha256Hash('test2');
      
      expect(hash1).not.toBe(hash2);
    });

    it('should produce 64-character hex string', () => {
      const hash = sha256Hash('test');
      
      expect(hash.length).toBe(64);
      expect(/^[0-9a-f]{64}$/.test(hash)).toBe(true);
    });

    it('should handle empty string', () => {
      const hash = sha256Hash('');
      
      expect(hash.length).toBe(64);
      expect(/^[0-9a-f]{64}$/.test(hash)).toBe(true);
    });

    it('should handle long strings', () => {
      const longString = 'a'.repeat(1000);
      const hash = sha256Hash(longString);
      
      expect(hash.length).toBe(64);
      expect(/^[0-9a-f]{64}$/.test(hash)).toBe(true);
    });

    it('should handle special characters', () => {
      const hash = sha256Hash('Hello, World! 🎮');
      
      expect(hash.length).toBe(64);
      expect(/^[0-9a-f]{64}$/.test(hash)).toBe(true);
    });
  });

  describe('Provably Fair Integration', () => {
    it('should maintain hash integrity through full round', () => {
      // Generate round
      const round = generatePenaltyRound('shooter');
      
      // Simulate player making choice
      const playerChoice: PenaltyDirection = 2;
      
      // Determine result
      const isGoal = isPenaltyGoal(playerChoice, round.systemChoice);
      
      // Verify hash after revealing
      const isVerified = verifyPenaltyResult(
        round.serverSeed,
        round.systemChoice,
        round.serverHash
      );
      
      expect(isVerified).toBe(true);
    });

    it('should detect tampering attempts', () => {
      const round = generatePenaltyRound('shooter');
      
      // Attacker tries to change system choice after seeing player choice
      const originalChoice = round.systemChoice;
      const tamperedChoice = ((originalChoice + 1) % 5) as PenaltyDirection;
      
      // Verification should fail
      const isVerified = verifyPenaltyResult(
        round.serverSeed,
        tamperedChoice,
        round.serverHash
      );
      
      expect(isVerified).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle all direction combinations', () => {
      const directions: PenaltyDirection[] = [0, 1, 2, 3, 4];
      
      for (const shooter of directions) {
        for (const keeper of directions) {
          const isGoal = isPenaltyGoal(shooter, keeper);
          expect(typeof isGoal).toBe('boolean');
          
          if (shooter === keeper) {
            expect(isGoal).toBe(false);
          } else {
            expect(isGoal).toBe(true);
          }
        }
      }
    });

    it('should handle boundary bet amounts', () => {
      expect(calculatePenaltyPayout(25, 0, true)).toBe(47); // floor(25 * 1.9)
      expect(calculatePenaltyPayout(2000, 5, true)).toBe(7000); // 2000 * 3.5
    });

    it('should handle zero combo count consistently', () => {
      const multiplier = calculatePenaltyMultiplier(0);
      const payout = calculatePenaltyPayout(100, 0, true);
      
      expect(multiplier).toBe(1.9);
      expect(payout).toBe(190);
    });
  });

  describe('Hash Verification Unit Tests', () => {
    it('should generate unique hashes for different seeds', () => {
      const hash1 = sha256Hash('seed1');
      const hash2 = sha256Hash('seed2');
      
      expect(hash1).not.toBe(hash2);
      expect(hash1.length).toBe(64);
      expect(hash2.length).toBe(64);
    });

    it('should generate same hash for same seed and choice', () => {
      const seed = 'test_seed_123';
      const choice = 2;
      
      const hash1 = sha256Hash(seed + choice.toString());
      const hash2 = sha256Hash(seed + choice.toString());
      
      expect(hash1).toBe(hash2);
    });

    it('should generate different hashes for same seed but different choices', () => {
      const seed = 'test_seed_123';
      
      const hash0 = sha256Hash(seed + '0');
      const hash1 = sha256Hash(seed + '1');
      const hash2 = sha256Hash(seed + '2');
      const hash3 = sha256Hash(seed + '3');
      const hash4 = sha256Hash(seed + '4');
      
      const hashes = [hash0, hash1, hash2, hash3, hash4];
      const uniqueHashes = new Set(hashes);
      
      expect(uniqueHashes.size).toBe(5);
    });

    it('should verify correct hash with matching seed and choice', () => {
      const seed = 'verification_test_seed';
      const choice: PenaltyDirection = 3;
      const hash = sha256Hash(seed + choice.toString());
      
      const isValid = verifyPenaltyResult(seed, choice, hash);
      expect(isValid).toBe(true);
    });

    it('should reject verification with wrong choice', () => {
      const seed = 'verification_test_seed';
      const correctChoice: PenaltyDirection = 3;
      const wrongChoice: PenaltyDirection = 1;
      const hash = sha256Hash(seed + correctChoice.toString());
      
      const isValid = verifyPenaltyResult(seed, wrongChoice, hash);
      expect(isValid).toBe(false);
    });

    it('should reject verification with tampered seed', () => {
      const originalSeed = 'original_seed';
      const tamperedSeed = 'tampered_seed';
      const choice: PenaltyDirection = 2;
      const hash = sha256Hash(originalSeed + choice.toString());
      
      const isValid = verifyPenaltyResult(tamperedSeed, choice, hash);
      expect(isValid).toBe(false);
    });

    it('should reject verification with tampered hash', () => {
      const seed = 'test_seed';
      const choice: PenaltyDirection = 4;
      const correctHash = sha256Hash(seed + choice.toString());
      const tamperedHash = correctHash.slice(0, -1) + 'f'; // Change last character
      
      const isValid = verifyPenaltyResult(seed, choice, tamperedHash);
      expect(isValid).toBe(false);
    });

    it('should handle hash verification for all direction choices', () => {
      const seed = 'all_directions_test';
      const directions: PenaltyDirection[] = [0, 1, 2, 3, 4];
      
      for (const direction of directions) {
        const hash = sha256Hash(seed + direction.toString());
        const isValid = verifyPenaltyResult(seed, direction, hash);
        expect(isValid).toBe(true);
      }
    });
  });

  describe('Combo Multiplier Unit Tests', () => {
    it('should return correct multiplier for each combo level', () => {
      const testCases = [
        { combo: 0, expected: 1.9 },
        { combo: 1, expected: 2.0 },
        { combo: 2, expected: 2.2 },
        { combo: 3, expected: 2.5 },
        { combo: 4, expected: 3.0 },
        { combo: 5, expected: 3.5 },
        { combo: 6, expected: 3.5 },
        { combo: 10, expected: 3.5 },
        { combo: 100, expected: 3.5 },
      ];
      
      for (const { combo, expected } of testCases) {
        expect(calculatePenaltyMultiplier(combo)).toBe(expected);
      }
    });

    it('should calculate correct payout for each combo level', () => {
      const betAmount = 100;
      const testCases = [
        { combo: 0, expected: 190 },  // 100 * 1.9
        { combo: 1, expected: 200 },  // 100 * 2.0
        { combo: 2, expected: 220 },  // 100 * 2.2
        { combo: 3, expected: 250 },  // 100 * 2.5
        { combo: 4, expected: 300 },  // 100 * 3.0
        { combo: 5, expected: 350 },  // 100 * 3.5
      ];
      
      for (const { combo, expected } of testCases) {
        expect(calculatePenaltyPayout(betAmount, combo, true)).toBe(expected);
      }
    });

    it('should return 0 payout for loss regardless of combo', () => {
      expect(calculatePenaltyPayout(100, 0, false)).toBe(0);
      expect(calculatePenaltyPayout(100, 5, false)).toBe(0);
      expect(calculatePenaltyPayout(2000, 10, false)).toBe(0);
    });

    it('should handle fractional payout amounts correctly', () => {
      // Test that payouts are floored
      expect(calculatePenaltyPayout(33, 0, true)).toBe(62);  // floor(33 * 1.9) = floor(62.7)
      expect(calculatePenaltyPayout(77, 1, true)).toBe(154); // floor(77 * 2.0) = 154
      expect(calculatePenaltyPayout(99, 2, true)).toBe(217); // floor(99 * 2.2) = floor(217.8)
    });

    it('should handle minimum bet with all combo levels', () => {
      const minBet = 25;
      expect(calculatePenaltyPayout(minBet, 0, true)).toBe(47);  // floor(25 * 1.9)
      expect(calculatePenaltyPayout(minBet, 1, true)).toBe(50);  // 25 * 2.0
      expect(calculatePenaltyPayout(minBet, 2, true)).toBe(55);  // 25 * 2.2
      expect(calculatePenaltyPayout(minBet, 5, true)).toBe(87);  // floor(25 * 3.5)
    });

    it('should handle maximum bet with all combo levels', () => {
      const maxBet = 2000;
      expect(calculatePenaltyPayout(maxBet, 0, true)).toBe(3800);  // 2000 * 1.9
      expect(calculatePenaltyPayout(maxBet, 1, true)).toBe(4000);  // 2000 * 2.0
      expect(calculatePenaltyPayout(maxBet, 2, true)).toBe(4400);  // 2000 * 2.2
      expect(calculatePenaltyPayout(maxBet, 5, true)).toBe(7000);  // 2000 * 3.5
    });

    it('should handle negative combo count as first win', () => {
      expect(calculatePenaltyMultiplier(-1)).toBe(1.9);
      expect(calculatePenaltyMultiplier(-10)).toBe(1.9);
      expect(calculatePenaltyPayout(100, -1, true)).toBe(190);
    });

    it('should maintain multiplier cap at 3.5x for high combos', () => {
      const highCombos = [5, 6, 7, 10, 20, 50, 100];
      
      for (const combo of highCombos) {
        expect(calculatePenaltyMultiplier(combo)).toBe(3.5);
      }
    });
  });

  describe('Power-Up Effect Unit Tests', () => {
    describe('Oracle Eye (Kahin Gözü)', () => {
      it('should always provide hint different from system choice', () => {
        for (let systemChoice = 0; systemChoice <= 4; systemChoice++) {
          for (let i = 0; i < 10; i++) {
            const effect = applyOracleEye(systemChoice);
            expect(effect.hint).not.toBe(systemChoice);
          }
        }
      });

      it('should provide hint within valid range', () => {
        for (let systemChoice = 0; systemChoice <= 4; systemChoice++) {
          const effect = applyOracleEye(systemChoice);
          expect(effect.hint).toBeGreaterThanOrEqual(0);
          expect(effect.hint).toBeLessThanOrEqual(4);
        }
      });

      it('should provide hint from adjacent directions only', () => {
        const adjacencyMap: Record<number, number[]> = {
          0: [1, 3],
          1: [0, 2],
          2: [1, 4],
          3: [0, 4],
          4: [2, 3],
        };
        
        for (let systemChoice = 0; systemChoice <= 4; systemChoice++) {
          for (let i = 0; i < 20; i++) {
            const effect = applyOracleEye(systemChoice);
            expect(adjacencyMap[systemChoice]).toContain(effect.hint);
          }
        }
      });

      it('should not affect payout calculation', () => {
        const basePayout = 1000;
        const oracleEffect = { type: 'kahin_gozu' as const, hint: 2 };
        
        expect(calculatePayoutWithPowerUp(basePayout, oracleEffect)).toBe(basePayout);
      });
    });

    describe('Iron Fist (Demir Yumruk)', () => {
      it('should provide exactly 30% win chance boost', () => {
        const effect = applyIronFist();
        expect(effect.winChanceBoost).toBe(0.30);
      });

      it('should force win with 100% probability', () => {
        let wins = 0;
        const trials = 100;
        
        for (let i = 0; i < trials; i++) {
          if (ironFistForcesWin(1.0)) wins++;
        }
        
        expect(wins).toBe(trials);
      });

      it('should never force win with 0% probability', () => {
        let wins = 0;
        const trials = 100;
        
        for (let i = 0; i < trials; i++) {
          if (ironFistForcesWin(0.0)) wins++;
        }
        
        expect(wins).toBe(0);
      });

      it('should force win approximately 30% of time', () => {
        let wins = 0;
        const trials = 1000;
        
        for (let i = 0; i < trials; i++) {
          if (ironFistForcesWin(0.30)) wins++;
        }
        
        const winRate = wins / trials;
        expect(winRate).toBeGreaterThan(0.25);
        expect(winRate).toBeLessThan(0.35);
      });

      it('should not affect payout calculation', () => {
        const basePayout = 1000;
        const ironFistEffect = { type: 'demir_yumruk' as const, winChanceBoost: 0.30 };
        
        expect(calculatePayoutWithPowerUp(basePayout, ironFistEffect)).toBe(basePayout);
      });
    });

    describe('Reflex (Refleks)', () => {
      it('should return effect with no backend properties', () => {
        const effect = applyReflex();
        
        expect(effect.type).toBe('refleks');
        expect(effect.hint).toBeUndefined();
        expect(effect.winChanceBoost).toBeUndefined();
        expect(effect.multiplierBoost).toBeUndefined();
      });

      it('should not affect payout calculation', () => {
        const basePayout = 1000;
        const reflexEffect = { type: 'refleks' as const };
        
        expect(calculatePayoutWithPowerUp(basePayout, reflexEffect)).toBe(basePayout);
      });
    });

    describe('Lucky Bag (Şans Çantası)', () => {
      it('should provide multiplier boost in valid range', () => {
        for (let i = 0; i < 100; i++) {
          const effect = applyLuckyBag();
          expect(effect.multiplierBoost).toBeGreaterThanOrEqual(1.1);
          expect(effect.multiplierBoost).toBeLessThanOrEqual(1.5);
        }
      });

      it('should apply multiplier boost to payout', () => {
        const basePayout = 1000;
        const testCases = [
          { boost: 1.1, expected: 1100 },
          { boost: 1.25, expected: 1250 },
          { boost: 1.5, expected: 1500 },
        ];
        
        for (const { boost, expected } of testCases) {
          const effect = { type: 'sans_cantasi' as const, multiplierBoost: boost };
          expect(calculatePayoutWithPowerUp(basePayout, effect)).toBe(expected);
        }
      });

      it('should floor decimal payout results', () => {
        const basePayout = 100;
        const effect = { type: 'sans_cantasi' as const, multiplierBoost: 1.234 };
        
        expect(calculatePayoutWithPowerUp(basePayout, effect)).toBe(123);
      });

      it('should work with minimum bet', () => {
        const minBet = 25;
        const effect = { type: 'sans_cantasi' as const, multiplierBoost: 1.5 };
        
        expect(calculatePayoutWithPowerUp(minBet, effect)).toBe(37); // floor(25 * 1.5)
      });

      it('should work with maximum bet', () => {
        const maxBet = 2000;
        const effect = { type: 'sans_cantasi' as const, multiplierBoost: 1.5 };
        
        expect(calculatePayoutWithPowerUp(maxBet, effect)).toBe(3000);
      });
    });

    describe('Power-Up Validation', () => {
      it('should validate all power-up types', () => {
        expect(isValidPowerUp('kahin_gozu')).toBe(true);
        expect(isValidPowerUp('demir_yumruk')).toBe(true);
        expect(isValidPowerUp('refleks')).toBe(true);
        expect(isValidPowerUp('sans_cantasi')).toBe(true);
      });

      it('should reject invalid power-up types', () => {
        expect(isValidPowerUp('invalid')).toBe(false);
        expect(isValidPowerUp('')).toBe(false);
        expect(isValidPowerUp('KAHIN_GOZU')).toBe(false);
        expect(isValidPowerUp('kahin gozu')).toBe(false);
      });

      it('should apply correct power-up effect based on type', () => {
        const systemChoice = 2;
        
        const oracleEffect = applyPowerUpEffect('kahin_gozu', systemChoice);
        expect(oracleEffect.type).toBe('kahin_gozu');
        expect(oracleEffect.hint).toBeDefined();
        
        const ironFistEffect = applyPowerUpEffect('demir_yumruk', systemChoice);
        expect(ironFistEffect.type).toBe('demir_yumruk');
        expect(ironFistEffect.winChanceBoost).toBe(0.30);
        
        const reflexEffect = applyPowerUpEffect('refleks', systemChoice);
        expect(reflexEffect.type).toBe('refleks');
        
        const luckyBagEffect = applyPowerUpEffect('sans_cantasi', systemChoice);
        expect(luckyBagEffect.type).toBe('sans_cantasi');
        expect(luckyBagEffect.multiplierBoost).toBeDefined();
      });

      it('should throw error for unknown power-up type', () => {
        expect(() => {
          applyPowerUpEffect('unknown_powerup' as any, 2);
        }).toThrow('Unknown power-up type');
      });
    });

    describe('Power-Up Refresh Logic', () => {
      it('should require refresh when no last refresh time', () => {
        expect(shouldRefreshPowerUps(undefined)).toBe(true);
      });

      it('should require refresh after exactly 12 hours', () => {
        const now = Date.now();
        const twelveHoursAgo = now - POWER_UP_REFRESH_INTERVAL_MS;
        
        expect(shouldRefreshPowerUps(twelveHoursAgo)).toBe(true);
      });

      it('should not require refresh before 12 hours', () => {
        const now = Date.now();
        const elevenHoursAgo = now - (11 * 60 * 60 * 1000);
        
        expect(shouldRefreshPowerUps(elevenHoursAgo)).toBe(false);
      });

      it('should not require refresh immediately after refresh', () => {
        const now = Date.now();
        
        expect(shouldRefreshPowerUps(now)).toBe(false);
      });

      it('should have correct refresh interval constant', () => {
        expect(POWER_UP_REFRESH_INTERVAL_MS).toBe(12 * 60 * 60 * 1000);
      });
    });
  });

  describe('Power-Up Effects', () => {
    describe('Kahin Gözü (Oracle Eye)', () => {
      it('should provide hint as adjacent direction to system choice', () => {
        // Test multiple system choices
        for (let systemChoice = 0; systemChoice <= 4; systemChoice++) {
          const effect = applyOracleEye(systemChoice);
          
          expect(effect.type).toBe('kahin_gozu');
          expect(effect.hint).toBeDefined();
          expect(effect.hint).toBeGreaterThanOrEqual(0);
          expect(effect.hint).toBeLessThanOrEqual(4);
          
          // Hint should be adjacent to system choice
          const adjacencyMap: Record<number, number[]> = {
            0: [1, 3],
            1: [0, 2],
            2: [1, 4],
            3: [0, 4],
            4: [2, 3],
          };
          
          expect(adjacencyMap[systemChoice]).toContain(effect.hint);
        }
      });

      it('should not reveal exact system choice', () => {
        for (let systemChoice = 0; systemChoice <= 4; systemChoice++) {
          const effect = applyOracleEye(systemChoice);
          // Hint should never be the exact system choice
          expect(effect.hint).not.toBe(systemChoice);
        }
      });
    });

    describe('Demir Yumruk (Iron Fist)', () => {
      it('should provide 30% win chance boost', () => {
        const effect = applyIronFist();
        
        expect(effect.type).toBe('demir_yumruk');
        expect(effect.winChanceBoost).toBe(0.30);
      });

      it('should force win based on probability', () => {
        // Test with 100% chance (should always win)
        let wins = 0;
        for (let i = 0; i < 100; i++) {
          if (ironFistForcesWin(1.0)) wins++;
        }
        expect(wins).toBe(100);
        
        // Test with 0% chance (should never win)
        wins = 0;
        for (let i = 0; i < 100; i++) {
          if (ironFistForcesWin(0.0)) wins++;
        }
        expect(wins).toBe(0);
        
        // Test with 30% chance (should win approximately 30% of time)
        wins = 0;
        const trials = 1000;
        for (let i = 0; i < trials; i++) {
          if (ironFistForcesWin(0.30)) wins++;
        }
        const winRate = wins / trials;
        // Allow 5% margin of error
        expect(winRate).toBeGreaterThan(0.25);
        expect(winRate).toBeLessThan(0.35);
      });
    });

    describe('Refleks (Reflex)', () => {
      it('should return reflex effect with no backend logic', () => {
        const effect = applyReflex();
        
        expect(effect.type).toBe('refleks');
        // Reflex is UI-only, no backend properties
        expect(effect.winChanceBoost).toBeUndefined();
        expect(effect.multiplierBoost).toBeUndefined();
        expect(effect.hint).toBeUndefined();
      });
    });

    describe('Şans Çantası (Lucky Bag)', () => {
      it('should provide multiplier boost between 1.1x and 1.5x', () => {
        // Test multiple times to ensure range
        for (let i = 0; i < 100; i++) {
          const effect = applyLuckyBag();
          
          expect(effect.type).toBe('sans_cantasi');
          expect(effect.multiplierBoost).toBeDefined();
          expect(effect.multiplierBoost).toBeGreaterThanOrEqual(1.1);
          expect(effect.multiplierBoost).toBeLessThanOrEqual(1.5);
        }
      });

      it('should apply multiplier boost to payout', () => {
        const basePayout = 1000;
        const powerUpEffect = {
          type: 'sans_cantasi' as const,
          multiplierBoost: 1.3,
        };
        
        const finalPayout = calculatePayoutWithPowerUp(basePayout, powerUpEffect);
        expect(finalPayout).toBe(1300); // 1000 * 1.3
      });

      it('should floor decimal payout results', () => {
        const basePayout = 100;
        const powerUpEffect = {
          type: 'sans_cantasi' as const,
          multiplierBoost: 1.25,
        };
        
        const finalPayout = calculatePayoutWithPowerUp(basePayout, powerUpEffect);
        expect(finalPayout).toBe(125); // floor(100 * 1.25)
      });
    });

    describe('Power-Up Integration', () => {
      it('should apply correct power-up based on type', () => {
        const systemChoice = 2;
        
        // Test each power-up type
        const oracleEffect = applyPowerUpEffect('kahin_gozu', systemChoice);
        expect(oracleEffect.type).toBe('kahin_gozu');
        expect(oracleEffect.hint).toBeDefined();
        
        const ironFistEffect = applyPowerUpEffect('demir_yumruk', systemChoice);
        expect(ironFistEffect.type).toBe('demir_yumruk');
        expect(ironFistEffect.winChanceBoost).toBe(0.30);
        
        const reflexEffect = applyPowerUpEffect('refleks', systemChoice);
        expect(reflexEffect.type).toBe('refleks');
        
        const luckyBagEffect = applyPowerUpEffect('sans_cantasi', systemChoice);
        expect(luckyBagEffect.type).toBe('sans_cantasi');
        expect(luckyBagEffect.multiplierBoost).toBeDefined();
      });

      it('should throw error for unknown power-up type', () => {
        expect(() => {
          applyPowerUpEffect('invalid_powerup' as any, 2);
        }).toThrow('Unknown power-up type');
      });

      it('should validate power-up types', () => {
        expect(isValidPowerUp('kahin_gozu')).toBe(true);
        expect(isValidPowerUp('demir_yumruk')).toBe(true);
        expect(isValidPowerUp('refleks')).toBe(true);
        expect(isValidPowerUp('sans_cantasi')).toBe(true);
        
        expect(isValidPowerUp('invalid')).toBe(false);
        expect(isValidPowerUp('')).toBe(false);
        expect(isValidPowerUp('KAHIN_GOZU')).toBe(false);
      });

      it('should not apply multiplier boost for non-lucky-bag power-ups', () => {
        const basePayout = 1000;
        
        // Oracle Eye should not affect payout
        const oracleEffect = { type: 'kahin_gozu' as const, hint: 1 };
        expect(calculatePayoutWithPowerUp(basePayout, oracleEffect)).toBe(basePayout);
        
        // Iron Fist should not affect payout (only forces win)
        const ironFistEffect = { type: 'demir_yumruk' as const, winChanceBoost: 0.30 };
        expect(calculatePayoutWithPowerUp(basePayout, ironFistEffect)).toBe(basePayout);
        
        // Reflex should not affect payout
        const reflexEffect = { type: 'refleks' as const };
        expect(calculatePayoutWithPowerUp(basePayout, reflexEffect)).toBe(basePayout);
      });
    });

    describe('Power-Up Refresh', () => {
      it('should require refresh when no last refresh time', () => {
        expect(shouldRefreshPowerUps(undefined)).toBe(true);
      });

      it('should require refresh after 12 hours', () => {
        const now = Date.now();
        const twelveHoursAgo = now - POWER_UP_REFRESH_INTERVAL_MS;
        
        expect(shouldRefreshPowerUps(twelveHoursAgo)).toBe(true);
      });

      it('should not require refresh before 12 hours', () => {
        const now = Date.now();
        const elevenHoursAgo = now - (POWER_UP_REFRESH_INTERVAL_MS - 60 * 60 * 1000);
        
        expect(shouldRefreshPowerUps(elevenHoursAgo)).toBe(false);
      });

      it('should have correct refresh interval (12 hours)', () => {
        const expectedMs = 12 * 60 * 60 * 1000;
        expect(POWER_UP_REFRESH_INTERVAL_MS).toBe(expectedMs);
      });
    });
  });
});
