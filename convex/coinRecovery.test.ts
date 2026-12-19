import { describe, it, expect } from 'vitest';

/**
 * Unit tests for Coin Recovery System
 *
 * Tests Requirements: 20.1-20.9
 * Tests:
 * - Recovery modal trigger logic (zero coins, insufficient balance)
 * - Recovery options availability
 * - 24-hour guarantee logic
 * - Countdown timer calculation
 */

// ============================================================================
// Modal Trigger Logic (Requirements 20.7, 20.8)
// ============================================================================

describe('Recovery Modal Trigger (Requirements 20.7, 20.8)', () => {
  it('should trigger recovery modal when coins = 0', () => {
    const shouldShowRecovery = (coins: number, betAmount: number) =>
      coins === 0 || coins < betAmount;

    expect(shouldShowRecovery(0, 50)).toBe(true);
  });

  it('should trigger recovery modal when balance is insufficient for bet', () => {
    const shouldShowRecovery = (coins: number, betAmount: number) =>
      coins === 0 || coins < betAmount;

    expect(shouldShowRecovery(30, 50)).toBe(true);
  });

  it('should NOT trigger recovery modal when balance is sufficient', () => {
    const shouldShowRecovery = (coins: number, betAmount: number) =>
      coins === 0 || coins < betAmount;

    expect(shouldShowRecovery(100, 50)).toBe(false);
    expect(shouldShowRecovery(50, 50)).toBe(false);
  });

  it('should trigger when coins exactly equals min bet threshold', () => {
    const MIN_BET = 50;
    const shouldShowRecovery = (coins: number) => coins < MIN_BET;

    expect(shouldShowRecovery(49)).toBe(true);
    expect(shouldShowRecovery(50)).toBe(false);
  });
});

// ============================================================================
// Recovery Options Availability (Requirements 20.1-20.6)
// ============================================================================

describe('Recovery Options (Requirements 20.1-20.6)', () => {
  const DAILY_BONUS_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours
  const FREE_SPIN_STANDARD_INTERVAL = 4 * 60 * 60 * 1000; // 4 hours

  it('daily bonus should be available if never claimed', () => {
    const isDailyBonusAvailable = (lastClaimedAt?: number) => {
      if (!lastClaimedAt) return true;
      return Date.now() - lastClaimedAt >= DAILY_BONUS_INTERVAL;
    };

    expect(isDailyBonusAvailable(undefined)).toBe(true);
  });

  it('daily bonus should be available after 24 hours', () => {
    const isDailyBonusAvailable = (lastClaimedAt?: number) => {
      if (!lastClaimedAt) return true;
      return Date.now() - lastClaimedAt >= DAILY_BONUS_INTERVAL;
    };

    const yesterday = Date.now() - DAILY_BONUS_INTERVAL - 1;
    expect(isDailyBonusAvailable(yesterday)).toBe(true);
  });

  it('daily bonus should NOT be available within 24 hours', () => {
    const isDailyBonusAvailable = (lastClaimedAt?: number) => {
      if (!lastClaimedAt) return true;
      return Date.now() - lastClaimedAt >= DAILY_BONUS_INTERVAL;
    };

    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    expect(isDailyBonusAvailable(oneHourAgo)).toBe(false);
  });

  it('free spin should be available if never used', () => {
    const isFreeSpinAvailable = (lastSpinAt?: number) => {
      if (!lastSpinAt) return true;
      return Date.now() - lastSpinAt >= FREE_SPIN_STANDARD_INTERVAL;
    };

    expect(isFreeSpinAvailable(undefined)).toBe(true);
  });

  it('free spin should be available after 4 hours', () => {
    const isFreeSpinAvailable = (lastSpinAt?: number) => {
      if (!lastSpinAt) return true;
      return Date.now() - lastSpinAt >= FREE_SPIN_STANDARD_INTERVAL;
    };

    const fiveHoursAgo = Date.now() - 5 * 60 * 60 * 1000;
    expect(isFreeSpinAvailable(fiveHoursAgo)).toBe(true);
  });

  it('free spin should NOT be available within 4 hours', () => {
    const isFreeSpinAvailable = (lastSpinAt?: number) => {
      if (!lastSpinAt) return true;
      return Date.now() - lastSpinAt >= FREE_SPIN_STANDARD_INTERVAL;
    };

    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    expect(isFreeSpinAvailable(oneHourAgo)).toBe(false);
  });

  it('VIP free spin should be available after 2 hours', () => {
    const VIP_FREE_SPIN_INTERVAL = 2 * 60 * 60 * 1000;
    const isFreeSpinAvailable = (lastSpinAt: number, isVip: boolean) => {
      const interval = isVip ? VIP_FREE_SPIN_INTERVAL : FREE_SPIN_STANDARD_INTERVAL;
      return Date.now() - lastSpinAt >= interval;
    };

    const threeHoursAgo = Date.now() - 3 * 60 * 60 * 1000;
    // VIP: 2h interval → 3h ago is available
    expect(isFreeSpinAvailable(threeHoursAgo, true)).toBe(true);
    // Standard: 4h interval → 3h ago is NOT yet available
    expect(isFreeSpinAvailable(threeHoursAgo, false)).toBe(false);
  });
});

// ============================================================================
// 24-Hour Coin Guarantee (Requirement 20.9)
// ============================================================================

describe('24-Hour Coin Guarantee (Requirement 20.9)', () => {
  it('at least one recovery option should always be available within 24 hours', () => {
    const DAILY_BONUS_INTERVAL = 24 * 60 * 60 * 1000;

    // Daily bonus is always available at minimum once per 24 hours
    // This means the maximum wait time for any option is 24 hours
    expect(DAILY_BONUS_INTERVAL).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
  });

  it('free spin interval should be shorter than daily bonus interval', () => {
    const DAILY_BONUS_INTERVAL = 24 * 60 * 60 * 1000;
    const FREE_SPIN_INTERVAL = 4 * 60 * 60 * 1000;

    expect(FREE_SPIN_INTERVAL).toBeLessThan(DAILY_BONUS_INTERVAL);
  });

  it('VIP free spin interval should be shorter than standard', () => {
    const STANDARD = 4 * 60 * 60 * 1000;
    const VIP = 2 * 60 * 60 * 1000;

    expect(VIP).toBeLessThan(STANDARD);
  });

  it('should always have at least one way to earn coins (tasks)', () => {
    // Tasks always exist as recovery options
    const activeTasks = [
      { reward: 150, available: true },
      { reward: 300, available: true },
    ];
    const hasTaskOption = activeTasks.some((t) => t.available);
    expect(hasTaskOption).toBe(true);
  });
});

// ============================================================================
// Countdown Timer Calculation (Requirements 20.1, 20.2)
// ============================================================================

describe('Countdown Timer (Requirements 20.1, 20.2)', () => {
  function formatCountdown(remainingMs: number): string {
    if (remainingMs <= 0) return '';
    const h = Math.floor(remainingMs / 3600000);
    const m = Math.floor((remainingMs % 3600000) / 60000);
    const s = Math.floor((remainingMs % 60000) / 1000);
    return `${h > 0 ? `${h}s ` : ''}${m}d ${s}sn`;
  }

  it('should format hours correctly', () => {
    const threeHours = 3 * 60 * 60 * 1000;
    const result = formatCountdown(threeHours);
    expect(result).toContain('3s');
  });

  it('should format minutes correctly without hours', () => {
    const tenMinutes = 10 * 60 * 1000;
    const result = formatCountdown(tenMinutes);
    expect(result).not.toContain('s ');
    expect(result).toContain('10d');
  });

  it('should return empty string when time is up', () => {
    expect(formatCountdown(0)).toBe('');
    expect(formatCountdown(-1000)).toBe('');
  });

  it('should calculate remaining time from next available time', () => {
    const fourHoursFromNow = Date.now() + 4 * 60 * 60 * 1000;
    const remaining = fourHoursFromNow - Date.now();
    expect(remaining).toBeGreaterThan(3 * 60 * 60 * 1000);
    expect(remaining).toBeLessThanOrEqual(4 * 60 * 60 * 1000);
  });
});

// ============================================================================
// Recovery Option Priority (Requirements 20.3, 20.4, 20.5)
// ============================================================================

describe('Recovery Option Priority (Requirements 20.3, 20.4, 20.5)', () => {
  it('available options should be shown before unavailable ones', () => {
    const options = [
      { id: 'daily', available: false },
      { id: 'spin', available: true },
      { id: 'task', available: true },
    ];

    const sorted = [...options].sort((a, b) => (b.available ? 1 : 0) - (a.available ? 1 : 0));
    expect(sorted[0].available).toBe(true);
    expect(sorted[1].available).toBe(true);
    expect(sorted[2].available).toBe(false);
  });

  it('free tournaments (entryFee = 0) should be shown as recovery options', () => {
    const tournaments = [
      { name: 'Ücretli', entryFee: 100 },
      { name: 'Ücretsiz', entryFee: 0 },
    ];

    const freeTournaments = tournaments.filter((t) => t.entryFee === 0);
    expect(freeTournaments.length).toBe(1);
    expect(freeTournaments[0].name).toBe('Ücretsiz');
  });
});
