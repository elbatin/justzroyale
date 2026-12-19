import { describe, it, expect } from 'vitest';
import {
  formatCoins,
  formatCoinChange,
  timeAgo,
  formatCountdown,
  formatDate,
  getXPForLevel,
  getLevelFromXP,
  getLevelProgress,
  truncate,
  generateId,
  capitalize,
  shuffle,
  pickRandom,
  chunk,
  clamp,
  lerp,
  roundTo,
} from './helpers';

/**
 * Unit tests for Utility Functions
 */

// ============================================================================
// Coin Formatting
// ============================================================================

describe('Coin Formatting', () => {
  it('should format values under 1000 as plain number', () => {
    expect(formatCoins(500)).toBe('500');
    expect(formatCoins(999)).toBe('999');
  });

  it('should format thousands as K', () => {
    expect(formatCoins(1000)).toBe('1K');
    expect(formatCoins(1500)).toBe('1.5K');
    expect(formatCoins(10000)).toBe('10K');
  });

  it('should format millions as M', () => {
    expect(formatCoins(1_000_000)).toBe('1M');
    expect(formatCoins(2_500_000)).toBe('2.5M');
  });

  it('should format coin change with + prefix', () => {
    expect(formatCoinChange(500)).toBe('+500');
    expect(formatCoinChange(1000)).toBe('+1K');
  });

  it('should format negative coin change with - prefix', () => {
    expect(formatCoinChange(-500)).toBe('-500');
  });
});

// ============================================================================
// Time Formatting
// ============================================================================

describe('Time Formatting', () => {
  it('should return "Az önce" for very recent timestamps', () => {
    expect(timeAgo(Date.now() - 5000)).toBe('Az önce');
  });

  it('should return minutes for recent timestamps', () => {
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    expect(timeAgo(fiveMinutesAgo)).toBe('5 dakika önce');
  });

  it('should return hours for timestamps in last day', () => {
    const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
    expect(timeAgo(twoHoursAgo)).toBe('2 saat önce');
  });

  it('should return days for old timestamps', () => {
    const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
    expect(timeAgo(threeDaysAgo)).toBe('3 gün önce');
  });

  it('formatCountdown should return HH:MM:SS', () => {
    expect(formatCountdown(3661000)).toBe('01:01:01');
    expect(formatCountdown(0)).toBe('00:00:00');
    expect(formatCountdown(-1000)).toBe('00:00:00');
  });

  it('formatCountdown should pad single digits', () => {
    expect(formatCountdown(65000)).toBe('00:01:05');
  });

  it('formatDate should return DD/MM/YYYY', () => {
    const ts = new Date(2024, 0, 15).getTime(); // Jan 15 2024
    expect(formatDate(ts)).toBe('15/01/2024');
  });
});

// ============================================================================
// Level & XP
// ============================================================================

describe('Level & XP', () => {
  it('getXPForLevel should return level * 1000', () => {
    expect(getXPForLevel(1)).toBe(1000);
    expect(getXPForLevel(5)).toBe(5000);
    expect(getXPForLevel(10)).toBe(10000);
  });

  it('getLevelFromXP should calculate correct level', () => {
    expect(getLevelFromXP(0)).toBe(1);
    expect(getLevelFromXP(999)).toBe(1);
    expect(getLevelFromXP(1000)).toBe(1);
    expect(getLevelFromXP(1001)).toBe(1);
    expect(getLevelFromXP(2000)).toBe(2);
    expect(getLevelFromXP(5500)).toBe(5);
  });

  it('getLevelProgress should return 0-100 percentage', () => {
    const progress = getLevelProgress(2500);
    expect(progress).toBeGreaterThanOrEqual(0);
    expect(progress).toBeLessThanOrEqual(100);
  });

  it('getLevelProgress should be 50 at midpoint of level', () => {
    // Level 2 = 2000-3000 XP, midpoint = 2500
    expect(getLevelProgress(2500)).toBe(50);
  });
});

// ============================================================================
// String Utilities
// ============================================================================

describe('String Utilities', () => {
  it('truncate should not truncate short strings', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('truncate should add ellipsis', () => {
    expect(truncate('hello world', 8)).toBe('hello...');
  });

  it('generateId should return correct length', () => {
    expect(generateId(8)).toHaveLength(8);
    expect(generateId(16)).toHaveLength(16);
  });

  it('generateId should return alphanumeric only', () => {
    const id = generateId(20);
    expect(/^[A-Za-z0-9]+$/.test(id)).toBe(true);
  });

  it('capitalize should uppercase first letter', () => {
    expect(capitalize('hello')).toBe('Hello');
    expect(capitalize('WORLD')).toBe('WORLD');
    expect(capitalize('')).toBe('');
  });
});

// ============================================================================
// Array Utilities
// ============================================================================

describe('Array Utilities', () => {
  it('shuffle should return same length array', () => {
    const arr = [1, 2, 3, 4, 5];
    expect(shuffle(arr)).toHaveLength(arr.length);
  });

  it('shuffle should contain same elements', () => {
    const arr = [1, 2, 3, 4, 5];
    const shuffled = shuffle(arr);
    expect(shuffled.sort()).toEqual([...arr].sort());
  });

  it('shuffle should not mutate original', () => {
    const arr = [1, 2, 3];
    shuffle(arr);
    expect(arr).toEqual([1, 2, 3]);
  });

  it('pickRandom should return an element from the array', () => {
    const arr = ['a', 'b', 'c'];
    const picked = pickRandom(arr);
    expect(arr).toContain(picked);
  });

  it('chunk should split array into correct sized pieces', () => {
    const arr = [1, 2, 3, 4, 5];
    const chunks = chunk(arr, 2);
    expect(chunks).toHaveLength(3);
    expect(chunks[0]).toEqual([1, 2]);
    expect(chunks[1]).toEqual([3, 4]);
    expect(chunks[2]).toEqual([5]);
  });

  it('chunk of exact size should produce even chunks', () => {
    const chunks = chunk([1, 2, 3, 4], 2);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toEqual([1, 2]);
    expect(chunks[1]).toEqual([3, 4]);
  });
});

// ============================================================================
// Number Utilities
// ============================================================================

describe('Number Utilities', () => {
  it('clamp should restrict value between min and max', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('clamp at boundaries should return boundary', () => {
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });

  it('lerp should interpolate correctly', () => {
    expect(lerp(0, 100, 0)).toBe(0);
    expect(lerp(0, 100, 1)).toBe(100);
    expect(lerp(0, 100, 0.5)).toBe(50);
  });

  it('lerp should clamp t to [0, 1]', () => {
    expect(lerp(0, 100, -1)).toBe(0);
    expect(lerp(0, 100, 2)).toBe(100);
  });

  it('roundTo should round to correct decimal places', () => {
    expect(roundTo(3.14159, 2)).toBe(3.14);
    expect(roundTo(2.678, 2)).toBe(2.68);
    expect(roundTo(1.5, 0)).toBe(2);
  });
});
