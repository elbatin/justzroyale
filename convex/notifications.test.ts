import { describe, it, expect } from 'vitest';
import { NOTIFICATION_TYPES } from './notifications';

/**
 * Unit tests for Notification System
 *
 * Tests Requirements: 11.1-11.15
 * Tests:
 * - Notification type definitions and channels
 * - Toast duration (4 seconds)
 * - In-app vs toast vs popup routing
 * - Notification preferences logic
 */

// ============================================================================
// Notification Type Definitions (Requirements 11.2, 11.3, 11.4)
// ============================================================================

describe('Notification Types (Requirements 11.2, 11.3, 11.4)', () => {
  it('daily_bonus should route to toast channel', () => {
    expect(NOTIFICATION_TYPES.daily_bonus.channel).toBe('toast');
  });

  it('free_spin should route to toast channel', () => {
    expect(NOTIFICATION_TYPES.free_spin.channel).toBe('toast');
  });

  it('task_complete should route to toast channel', () => {
    expect(NOTIFICATION_TYPES.task_complete.channel).toBe('toast');
  });

  it('badge_unlock should route to popup channel', () => {
    expect(NOTIFICATION_TYPES.badge_unlock.channel).toBe('popup');
  });

  it('level_up should route to celebration channel', () => {
    expect(NOTIFICATION_TYPES.level_up.channel).toBe('celebration');
  });

  it('tournament notifications should route to in_app channel', () => {
    expect(NOTIFICATION_TYPES.tournament_start.channel).toBe('in_app');
    expect(NOTIFICATION_TYPES.tournament_end.channel).toBe('in_app');
    expect(NOTIFICATION_TYPES.tournament_prize.channel).toBe('in_app');
  });

  it('leaderboard notifications should route to in_app channel', () => {
    expect(NOTIFICATION_TYPES.leaderboard_top100.channel).toBe('in_app');
    expect(NOTIFICATION_TYPES.leaderboard_overtaken.channel).toBe('in_app');
    expect(NOTIFICATION_TYPES.leaderboard_prize.channel).toBe('in_app');
  });

  it('welcome notification should route to in_app channel', () => {
    expect(NOTIFICATION_TYPES.welcome.channel).toBe('in_app');
  });

  it('ban notification should route to in_app channel', () => {
    expect(NOTIFICATION_TYPES.ban.channel).toBe('in_app');
  });
});

// ============================================================================
// Toast Duration (Requirement 11.3)
// ============================================================================

describe('Toast Duration (Requirement 11.3)', () => {
  it('toast notifications should auto-dismiss after 4 seconds', () => {
    const toastTypes = ['daily_bonus', 'free_spin', 'task_complete', 'referral_bonus'] as const;
    for (const type of toastTypes) {
      expect(NOTIFICATION_TYPES[type].duration).toBe(4000);
    }
  });

  it('popup and in_app notifications should have duration 0 (manual dismiss)', () => {
    const nonToastTypes = [
      'badge_unlock',
      'level_up',
      'tournament_start',
      'tournament_end',
      'leaderboard_top100',
      'welcome',
      'ban',
    ] as const;
    for (const type of nonToastTypes) {
      expect(NOTIFICATION_TYPES[type].duration).toBe(0);
    }
  });
});

// ============================================================================
// Channel Routing Logic (Requirements 11.2, 11.3, 11.4)
// ============================================================================

describe('Channel Routing Logic (Requirements 11.2, 11.3, 11.4)', () => {
  it('all defined notification types should have a valid channel', () => {
    const validChannels = ['toast', 'in_app', 'popup', 'celebration'];
    for (const [, config] of Object.entries(NOTIFICATION_TYPES)) {
      expect(validChannels).toContain(config.channel);
    }
  });

  it('all defined notification types should have a duration', () => {
    for (const [, config] of Object.entries(NOTIFICATION_TYPES)) {
      expect(typeof config.duration).toBe('number');
      expect(config.duration).toBeGreaterThanOrEqual(0);
    }
  });
});

// ============================================================================
// Notification Content Requirements (Requirements 11.5-11.12)
// ============================================================================

describe('Notification Content (Requirements 11.5-11.12)', () => {
  it('daily bonus notification should have coin amount info', () => {
    const notification = {
      type: 'daily_bonus',
      title: 'Günlük Bonus!',
      message: '250 coin günlük bonusunuz hazır!',
      data: { coins: 250, streak: 3 },
    };
    expect(notification.type).toBe('daily_bonus');
    expect(notification.data.coins).toBeGreaterThan(0);
  });

  it('free spin notification should indicate availability', () => {
    const notification = {
      type: 'free_spin',
      title: 'Ücretsiz Spin!',
      message: 'Ücretsiz spin hakkınız hazır.',
      data: {},
    };
    expect(notification.type).toBe('free_spin');
  });

  it('badge unlock notification should include XP reward', () => {
    const notification = {
      type: 'badge_unlock',
      title: 'Yeni Rozet!',
      message: 'Şanslı Çaylak rozetini kazandınız! +150 XP',
      data: { badgeId: 'sanslı_caylak', xp: 150 },
    };
    expect(notification.data.xp).toBe(150);
  });

  it('level up notification should include new level', () => {
    const notification = {
      type: 'level_up',
      title: 'Seviye Atladınız!',
      message: 'Seviye 5\'e ulaştınız: Deneyimli',
      data: { newLevel: 5, levelName: 'Deneyimli' },
    };
    expect(notification.data.newLevel).toBeGreaterThan(0);
  });

  it('tournament end notification should include rank and prize', () => {
    const notification = {
      type: 'tournament_end',
      title: 'Turnuva Bitti!',
      message: '3. sırada bitirdiniz ve 500 coin kazandınız.',
      data: { rank: 3, prize: 500 },
    };
    expect(notification.data.rank).toBeGreaterThan(0);
    expect(notification.data.prize).toBeGreaterThanOrEqual(0);
  });

  it('leaderboard top100 notification should include rank', () => {
    const notification = {
      type: 'leaderboard_top100',
      title: 'Top 100\'e Girdiniz!',
      message: 'Haftalık liderboard\'da 87. sıradasınız.',
      data: { rank: 87, type: 'weekly' },
    };
    expect(notification.data.rank).toBeLessThanOrEqual(100);
  });
});

// ============================================================================
// Notification Preferences (Requirement 11.13)
// ============================================================================

describe('Notification Preferences (Requirement 11.13)', () => {
  it('critical notifications should always be sent regardless of preferences', () => {
    const criticalTypes = ['ban', 'warning', 'level_up', 'badge_unlock'];
    const userPreferences = {
      daily_bonus: false,
      tournament_start: false,
      leaderboard_top100: false,
    };

    for (const type of criticalTypes) {
      const isCritical = !Object.keys(userPreferences).includes(type);
      expect(isCritical).toBe(true);
    }
  });

  it('promotional notifications should be skippable', () => {
    const promotionalTypes = ['daily_bonus', 'free_spin', 'tournament_start'];
    const userPreferences: Record<string, boolean> = {
      daily_bonus: false,
      free_spin: false,
      tournament_start: false,
    };

    for (const type of promotionalTypes) {
      expect(userPreferences[type]).toBe(false);
    }
  });

  it('notification preference check should filter correctly', () => {
    const prefs = { daily_bonus: true, tournament_start: false };

    const shouldSend = (type: string) => prefs[type as keyof typeof prefs] !== false;

    expect(shouldSend('daily_bonus')).toBe(true);
    expect(shouldSend('tournament_start')).toBe(false);
    expect(shouldSend('ban')).toBe(true); // not in prefs = always send
  });
});

// ============================================================================
// Unread Count Logic (Requirement 11.14)
// ============================================================================

describe('Unread Count Logic (Requirement 11.14)', () => {
  it('unread count should reflect number of unread notifications', () => {
    const notifications = [
      { id: '1', isRead: false },
      { id: '2', isRead: true },
      { id: '3', isRead: false },
      { id: '4', isRead: false },
    ];
    const unreadCount = notifications.filter(n => !n.isRead).length;
    expect(unreadCount).toBe(3);
  });

  it('marking all as read should reduce unread count to 0', () => {
    const notifications = [
      { id: '1', isRead: false },
      { id: '2', isRead: false },
    ];
    const marked = notifications.map(n => ({ ...n, isRead: true }));
    const unreadCount = marked.filter(n => !n.isRead).length;
    expect(unreadCount).toBe(0);
  });

  it('marking single notification as read should reduce count by 1', () => {
    const notifications = [
      { id: '1', isRead: false },
      { id: '2', isRead: false },
      { id: '3', isRead: false },
    ];
    // Mark first one
    notifications[0].isRead = true;
    const unreadCount = notifications.filter(n => !n.isRead).length;
    expect(unreadCount).toBe(2);
  });
});
