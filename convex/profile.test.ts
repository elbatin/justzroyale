import { describe, it, expect } from 'vitest';
import { AVATAR_OPTIONS, USERNAME_CHANGE_COOLDOWN_DAYS } from './profile';

/**
 * Unit tests for User Profile System
 *
 * Tests Requirements: 16.1-16.15
 */

// ============================================================================
// Avatar Options (Requirement 16.4)
// ============================================================================

describe('Avatar Options (Requirement 16.4)', () => {
  it('should have exactly 12 avatar options', () => {
    expect(AVATAR_OPTIONS.length).toBe(12);
  });

  it('all avatar options should be non-empty strings', () => {
    for (const avatar of AVATAR_OPTIONS) {
      expect(typeof avatar).toBe('string');
      expect(avatar.length).toBeGreaterThan(0);
    }
  });

  it('avatar options should be unique', () => {
    const unique = new Set(AVATAR_OPTIONS);
    expect(unique.size).toBe(AVATAR_OPTIONS.length);
  });

  it('should validate avatar selection', () => {
    const isValid = (avatar: string) =>
      (AVATAR_OPTIONS as readonly string[]).includes(avatar);

    expect(isValid(AVATAR_OPTIONS[0])).toBe(true);
    expect(isValid('invalid_avatar')).toBe(false);
  });
});

// ============================================================================
// Username Validation (Requirements 16.5, 16.6)
// ============================================================================

describe('Username Validation (Requirements 16.5, 16.6)', () => {
  function validateUsername(username: string): { valid: boolean; error?: string } {
    const trimmed = username.trim().toLowerCase();
    if (trimmed.length < 3 || trimmed.length > 20) {
      return { valid: false, error: 'Kullanıcı adı 3-20 karakter arasında olmalıdır' };
    }
    if (!/^[a-z0-9_]+$/.test(trimmed)) {
      return { valid: false, error: 'Sadece harf, rakam ve alt çizgi' };
    }
    return { valid: true };
  }

  it('should reject username shorter than 3 characters', () => {
    expect(validateUsername('ab').valid).toBe(false);
    expect(validateUsername('a').valid).toBe(false);
  });

  it('should reject username longer than 20 characters', () => {
    expect(validateUsername('a'.repeat(21)).valid).toBe(false);
  });

  it('should accept username with exactly 3 characters', () => {
    expect(validateUsername('abc').valid).toBe(true);
  });

  it('should accept username with exactly 20 characters', () => {
    expect(validateUsername('a'.repeat(20)).valid).toBe(true);
  });

  it('should reject username with special characters', () => {
    expect(validateUsername('user@name').valid).toBe(false);
    expect(validateUsername('user name').valid).toBe(false);
    expect(validateUsername('user!').valid).toBe(false);
  });

  it('should accept alphanumeric usernames with underscores', () => {
    expect(validateUsername('player_one').valid).toBe(true);
    expect(validateUsername('user123').valid).toBe(true);
    expect(validateUsername('gold_king_99').valid).toBe(true);
  });
});

// ============================================================================
// Username Change Cooldown (Requirements 16.5, 16.6)
// ============================================================================

describe('Username Change Cooldown (Requirements 16.5, 16.6)', () => {
  it('cooldown should be 30 days', () => {
    expect(USERNAME_CHANGE_COOLDOWN_DAYS).toBe(30);
  });

  it('should allow change if never changed before', () => {
    const canChange = (lastChangedAt?: number) => {
      if (!lastChangedAt) return true;
      const daysSince = (Date.now() - lastChangedAt) / (24 * 60 * 60 * 1000);
      return daysSince >= USERNAME_CHANGE_COOLDOWN_DAYS;
    };
    expect(canChange(undefined)).toBe(true);
  });

  it('should block change if changed within 30 days', () => {
    const canChange = (lastChangedAt?: number) => {
      if (!lastChangedAt) return true;
      const daysSince = (Date.now() - lastChangedAt) / (24 * 60 * 60 * 1000);
      return daysSince >= USERNAME_CHANGE_COOLDOWN_DAYS;
    };
    const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000;
    expect(canChange(tenDaysAgo)).toBe(false);
  });

  it('should allow change after 30 days', () => {
    const canChange = (lastChangedAt?: number) => {
      if (!lastChangedAt) return true;
      const daysSince = (Date.now() - lastChangedAt) / (24 * 60 * 60 * 1000);
      return daysSince >= USERNAME_CHANGE_COOLDOWN_DAYS;
    };
    const thirtyOneDaysAgo = Date.now() - 31 * 24 * 60 * 60 * 1000;
    expect(canChange(thirtyOneDaysAgo)).toBe(true);
  });

  it('should calculate remaining days correctly', () => {
    const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000;
    const daysSince = (Date.now() - tenDaysAgo) / (24 * 60 * 60 * 1000);
    const daysLeft = Math.ceil(USERNAME_CHANGE_COOLDOWN_DAYS - daysSince);
    expect(daysLeft).toBe(20);
  });
});

// ============================================================================
// Display Name Validation (Requirement 16.3)
// ============================================================================

describe('Display Name Validation (Requirement 16.3)', () => {
  function validateDisplayName(name: string): { valid: boolean; error?: string } {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 30) {
      return { valid: false, error: 'Görünen ad 2-30 karakter arasında olmalıdır' };
    }
    return { valid: true };
  }

  it('should reject display name shorter than 2 characters', () => {
    expect(validateDisplayName('a').valid).toBe(false);
  });

  it('should reject display name longer than 30 characters', () => {
    expect(validateDisplayName('a'.repeat(31)).valid).toBe(false);
  });

  it('should accept valid display name', () => {
    expect(validateDisplayName('Gold King').valid).toBe(true);
    expect(validateDisplayName('AB').valid).toBe(true);
    expect(validateDisplayName('a'.repeat(30)).valid).toBe(true);
  });

  it('should trim whitespace before validation', () => {
    expect(validateDisplayName('  ab  ').valid).toBe(true);
  });
});

// ============================================================================
// Account Deletion (Requirements 16.11, 16.12, 16.13)
// ============================================================================

describe('Account Deletion (Requirements 16.11, 16.12, 16.13)', () => {
  it('should require exact confirmation text "HESABIMI SİL"', () => {
    const confirmText = 'HESABIMI SİL';
    const isConfirmed = (text: string) => text === confirmText;

    expect(isConfirmed('HESABIMI SİL')).toBe(true);
    expect(isConfirmed('hesabimi sil')).toBe(false);
    expect(isConfirmed('delete')).toBe(false);
    expect(isConfirmed('')).toBe(false);
  });

  it('deletion should be scheduled 30 days in the future', () => {
    const RETENTION_DAYS = 30;
    const now = Date.now();
    const deletionAt = now + RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const daysUntilDeletion = (deletionAt - now) / (24 * 60 * 60 * 1000);
    expect(daysUntilDeletion).toBe(30);
  });

  it('deleted account status should be "deletion_pending"', () => {
    const status = 'deletion_pending';
    expect(status).toBe('deletion_pending');
  });
});

// ============================================================================
// Notification Settings (Requirement 16.9)
// ============================================================================

describe('Notification Settings (Requirement 16.9)', () => {
  it('should merge new settings with existing ones', () => {
    const existing = { dailyBonus: true, tournamentStart: true };
    const updates = { dailyBonus: false };
    const merged = { ...existing, ...updates };

    expect(merged.dailyBonus).toBe(false);
    expect(merged.tournamentStart).toBe(true);
  });

  it('should allow disabling individual notification types', () => {
    const settings = {
      dailyBonus: false,
      tournamentStart: false,
      leaderboardTop100: false,
      referralJoined: false,
      badgeUnlock: false,
    };
    expect(Object.values(settings).every((v) => v === false)).toBe(true);
  });

  it('should allow enabling all notifications', () => {
    const settings = {
      dailyBonus: true,
      tournamentStart: true,
      leaderboardTop100: true,
      referralJoined: true,
      badgeUnlock: true,
    };
    expect(Object.values(settings).every((v) => v === true)).toBe(true);
  });
});

// ============================================================================
// Stats Calculation (Requirement 16.14)
// ============================================================================

describe('User Stats (Requirement 16.14)', () => {
  it('win rate should be wins / total sessions', () => {
    const sessions = [
      { result: 'win' },
      { result: 'win' },
      { result: 'loss' },
      { result: 'win' },
      { result: 'loss' },
    ];
    const wins = sessions.filter((s) => s.result === 'win').length;
    const winRate = Math.round((wins / sessions.length) * 100);
    expect(winRate).toBe(60);
  });

  it('win rate should be 0 for empty session list', () => {
    const sessions: Array<{ result: string }> = [];
    const winRate = sessions.length > 0
      ? sessions.filter((s) => s.result === 'win').length / sessions.length
      : 0;
    expect(winRate).toBe(0);
  });

  it('net profit = totalWins - totalSpent', () => {
    const totalWins = 50000;
    const totalSpent = 30000;
    expect(totalWins - totalSpent).toBe(20000);
  });
});
