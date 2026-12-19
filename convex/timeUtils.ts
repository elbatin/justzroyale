/**
 * Shared time utility functions for Convex modules.
 * Single source of truth — previously duplicated between leaderboard.ts and aviator.ts.
 */

/**
 * Returns the ISO date string for the Monday that starts the week containing `date`.
 * Example: "2024-01-15"
 */
export function getWeekStart(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  d.setUTCDate(diff);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

/**
 * Returns the ISO date string for the 1st of the month containing `date`.
 * Example: "2024-01-01"
 */
export function getMonthStart(date: Date = new Date()): string {
  const d = new Date(date);
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

/**
 * Accepts a Unix timestamp (ms) instead of a Date object.
 * Convenience wrapper used by aviator.ts.
 */
export function weekStartFromMs(now: number = Date.now()): string {
  return getWeekStart(new Date(now));
}
