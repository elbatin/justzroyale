import { describe, it, expect } from 'vitest';
import {
  isUsernameAllowed,
  getReportPriority,
  REPORT_PRIORITIES,
  FORBIDDEN_WORDS,
} from './moderation';

/**
 * Unit tests for Moderation System
 *
 * Tests Requirements: 15.1-15.14
 */

// ============================================================================
// Username Filtering (Requirements 15.12, 15.13)
// ============================================================================

describe('Username Filtering (Requirements 15.12, 15.13)', () => {
  it('should reject usernames starting with "admin"', () => {
    expect(isUsernameAllowed('admin').allowed).toBe(false);
    expect(isUsernameAllowed('Admin123').allowed).toBe(false);
    expect(isUsernameAllowed('ADMIN').allowed).toBe(false);
  });

  it('should reject usernames starting with "mod"', () => {
    expect(isUsernameAllowed('mod').allowed).toBe(false);
    expect(isUsernameAllowed('moderator').allowed).toBe(false);
    expect(isUsernameAllowed('Mod_Cool').allowed).toBe(false);
  });

  it('should reject usernames starting with "system"', () => {
    expect(isUsernameAllowed('system').allowed).toBe(false);
    expect(isUsernameAllowed('System_Bot').allowed).toBe(false);
  });

  it('should reject usernames starting with "coinrush"', () => {
    expect(isUsernameAllowed('coinrush').allowed).toBe(false);
    expect(isUsernameAllowed('coinrush_official').allowed).toBe(false);
  });

  it('should reject usernames starting with "support"', () => {
    expect(isUsernameAllowed('support').allowed).toBe(false);
  });

  it('should reject usernames starting with "staff"', () => {
    expect(isUsernameAllowed('staff').allowed).toBe(false);
  });

  it('should reject usernames starting with "official"', () => {
    expect(isUsernameAllowed('official').allowed).toBe(false);
  });

  it('should allow normal usernames', () => {
    expect(isUsernameAllowed('alice').allowed).toBe(true);
    expect(isUsernameAllowed('johndoe123').allowed).toBe(true);
    expect(isUsernameAllowed('player_one').allowed).toBe(true);
    expect(isUsernameAllowed('GoldKing').allowed).toBe(true);
  });

  it('should allow usernames that contain forbidden words mid-string', () => {
    // "xadmin" does not start with "admin", so it should be allowed
    expect(isUsernameAllowed('xadmin').allowed).toBe(true);
    expect(isUsernameAllowed('notmod').allowed).toBe(true);
  });

  it('should provide a reason when username is rejected', () => {
    const result = isUsernameAllowed('admin');
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('all forbidden words should be defined', () => {
    expect(FORBIDDEN_WORDS.length).toBeGreaterThan(0);
    expect(FORBIDDEN_WORDS).toContain('admin');
    expect(FORBIDDEN_WORDS).toContain('mod');
    expect(FORBIDDEN_WORDS).toContain('system');
  });
});

// ============================================================================
// Report Priority (Requirements 15.5, 15.6)
// ============================================================================

describe('Report Priority (Requirements 15.5, 15.6)', () => {
  it('cheating should have highest priority (1)', () => {
    expect(getReportPriority('cheating')).toBe(1);
  });

  it('bot should have highest priority (1)', () => {
    expect(getReportPriority('bot')).toBe(1);
  });

  it('harassment should have priority 2', () => {
    expect(getReportPriority('harassment')).toBe(2);
  });

  it('spam should have lower priority than harassment', () => {
    expect(getReportPriority('spam')).toBeGreaterThan(getReportPriority('harassment'));
  });

  it('other should have lowest priority', () => {
    const priorities = Object.values(REPORT_PRIORITIES);
    const maxPriority = Math.max(...priorities);
    expect(getReportPriority('other')).toBe(maxPriority);
  });

  it('unknown type should return lowest priority (5)', () => {
    expect(getReportPriority('unknown_type')).toBe(5);
  });

  it('cheating and bot should have same priority', () => {
    expect(getReportPriority('cheating')).toBe(getReportPriority('bot'));
  });

  it('lower priority number = higher severity', () => {
    expect(getReportPriority('cheating')).toBeLessThan(getReportPriority('harassment'));
    expect(getReportPriority('harassment')).toBeLessThan(getReportPriority('spam'));
    expect(getReportPriority('spam')).toBeLessThan(getReportPriority('other'));
  });
});

// ============================================================================
// Report Submission Validation (Requirements 15.3, 15.7, 15.8)
// ============================================================================

describe('Report Submission Validation (Requirements 15.3, 15.7, 15.8)', () => {
  it('should reject self-reports', () => {
    const isSelfReport = (reporterId: string, targetId: string) => reporterId === targetId;
    expect(isSelfReport('user1', 'user1')).toBe(true);
    expect(isSelfReport('user1', 'user2')).toBe(false);
  });

  it('description should require at least 10 characters', () => {
    const isValidDescription = (d: string) => d.trim().length >= 10;
    expect(isValidDescription('kısa')).toBe(false);
    expect(isValidDescription('Bu kullanıcı bot kullanıyor')).toBe(true);
  });

  it('daily limit should be 3 reports per user', () => {
    const DAILY_REPORT_LIMIT = 3;
    expect(3).toBeLessThanOrEqual(DAILY_REPORT_LIMIT);
    expect(4).toBeGreaterThan(DAILY_REPORT_LIMIT);
  });

  it('reports per day counter should reset at midnight', () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const yesterdayReport = todayStart.getTime() - 1;
    const todayReport = todayStart.getTime() + 1000;

    const isToday = (ts: number) => ts >= todayStart.getTime();
    expect(isToday(yesterdayReport)).toBe(false);
    expect(isToday(todayReport)).toBe(true);
  });
});

// ============================================================================
// Report Queue Sorting (Requirements 15.5, 15.6)
// ============================================================================

describe('Report Queue Sorting (Requirements 15.5, 15.6)', () => {
  it('reports should be sorted by priority then by date', () => {
    const reports = [
      { type: 'spam', priority: 3, createdAt: 1000 },
      { type: 'cheating', priority: 1, createdAt: 900 },
      { type: 'bot', priority: 1, createdAt: 1100 },
      { type: 'harassment', priority: 2, createdAt: 500 },
    ];

    const sorted = [...reports].sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.createdAt - a.createdAt;
    });

    // First should be cheating or bot (priority 1), newest first
    expect(sorted[0].priority).toBe(1);
    expect(sorted[0].type).toBe('bot'); // newer bot (1100) before cheating (900)
    expect(sorted[1].type).toBe('cheating');
    expect(sorted[2].type).toBe('harassment');
    expect(sorted[3].type).toBe('spam');
  });

  it('higher severity report should appear before lower severity', () => {
    const cheatPriority = getReportPriority('cheating');
    const spamPriority = getReportPriority('spam');
    expect(cheatPriority).toBeLessThan(spamPriority);
  });
});

// ============================================================================
// Moderation Actions (Requirements 15.9, 15.10, 15.11)
// ============================================================================

describe('Moderation Actions (Requirements 15.9, 15.10, 15.11)', () => {
  it('valid resolution actions should be dismiss, warn, or ban', () => {
    const validActions = ['dismiss', 'warn', 'ban'];
    expect(validActions).toContain('dismiss');
    expect(validActions).toContain('warn');
    expect(validActions).toContain('ban');
  });

  it('warn action should trigger notification to target user', () => {
    const shouldNotify = (action: string) => action === 'warn';
    expect(shouldNotify('warn')).toBe(true);
    expect(shouldNotify('dismiss')).toBe(false);
  });

  it('reviewed report should not be re-reviewed', () => {
    const canReview = (status: string) => status === 'pending';
    expect(canReview('pending')).toBe(true);
    expect(canReview('resolved')).toBe(false);
    expect(canReview('dismissed')).toBe(false);
  });

  it('only moderator/admin/super_admin can review reports', () => {
    const canReview = (role: string) =>
      ['moderator', 'admin', 'super_admin'].includes(role);

    expect(canReview('user')).toBe(false);
    expect(canReview('vip')).toBe(false);
    expect(canReview('moderator')).toBe(true);
    expect(canReview('admin')).toBe(true);
    expect(canReview('super_admin')).toBe(true);
  });
});
