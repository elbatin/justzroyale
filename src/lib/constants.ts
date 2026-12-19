export const STARTING_COINS = 1000;
export const DAILY_BONUS_BASE = [100, 150, 200, 250, 300, 400, 500];

export const BLACKJACK_MIN_BET = 50;
export const BLACKJACK_MAX_BET_STANDARD = 5000;
export const BLACKJACK_MAX_BET_VIP = 10000;

export const SLOT_MIN_BET = 10;
export const SLOT_MAX_BET = 1000;
export const SLOT_PAYLINES = 20;

export const PENALTY_MIN_BET = 25;
export const PENALTY_MAX_BET = 2000;

export const XP_PER_GAME = 10;
export const XP_WIN_BONUS = 25;
export const XP_DAILY_BONUS = 30;
export const XP_DAILY_TASK = 100;
export const XP_WEEKLY_TASK = 300;
export const XP_BADGE = 150;

export const FREE_SPIN_INTERVAL_STANDARD = 4 * 60 * 60 * 1000; // 4 hours
export const FREE_SPIN_INTERVAL_VIP = 2 * 60 * 60 * 1000; // 2 hours

export const LEVELS = [
  { level: 1, xp: 0, name: 'Çaylak' },
  { level: 2, xp: 100, name: 'Acemi' },
  { level: 3, xp: 250, name: 'Oyuncu' },
  { level: 10, xp: 2000, name: 'Deneyimli' },
  { level: 16, xp: 5000, name: 'Usta' },
  { level: 21, xp: 10000, name: 'Profesyonel' },
  { level: 31, xp: 25000, name: 'VIP' },
  { level: 41, xp: 50000, name: 'Efsane' },
];
