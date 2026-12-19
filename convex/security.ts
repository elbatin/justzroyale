/**
 * Security System - Rate Limiting Logic
 *
 * Pure functions for rate limiting calculations used by mutations.
 * Actual enforcement happens in Convex mutations via these helpers.
 *
 * Requirements: 13.1-13.16
 */

/**
 * Rate limit configuration constants (Requirements 13.3-13.9)
 */
export const RATE_LIMITS = {
  login: {
    maxAttempts: 10,
    windowMs: 15 * 60 * 1000,       // 15 minutes
    lockoutThresholds: [
      { attempts: 5, lockoutMs: 5 * 60 * 1000 },    // 5 min
      { attempts: 10, lockoutMs: 30 * 60 * 1000 },  // 30 min
      { attempts: 20, lockoutMs: 60 * 60 * 1000 },  // 1 hour IP ban
    ],
  },
  registration: {
    maxPerHour: 5,
    windowMs: 60 * 60 * 1000,        // 1 hour
  },
  api: {
    maxPerMinute: 100,
    windowMs: 60 * 1000,             // 1 minute
  },
  gameActions: {
    slotSpinPerSecond: 1,
    blackjackActionPerSecond: 2,
    windowMs: 1000,                  // 1 second
  },
} as const;

/**
 * Calculate login lockout duration based on failed attempt count
 *
 * Requirements: 13.4, 13.5, 13.6
 */
export function getLoginLockoutMs(failedAttempts: number): number {
  if (failedAttempts >= 20) return RATE_LIMITS.login.lockoutThresholds[2].lockoutMs; // 1 hour
  if (failedAttempts >= 10) return RATE_LIMITS.login.lockoutThresholds[1].lockoutMs; // 30 min
  if (failedAttempts >= 5) return RATE_LIMITS.login.lockoutThresholds[0].lockoutMs;  // 5 min
  return 0;
}

/**
 * Check if an IP is rate limited for login
 *
 * Requirements: 13.3
 */
export function isLoginRateLimited(
  attempts: Array<{ timestamp: number }>,
  windowMs: number = RATE_LIMITS.login.windowMs
): boolean {
  const cutoff = Date.now() - windowMs;
  const recentAttempts = attempts.filter((a) => a.timestamp > cutoff);
  return recentAttempts.length >= RATE_LIMITS.login.maxAttempts;
}

/**
 * Check if registration is rate limited for an IP
 *
 * Requirements: 13.7
 */
export function isRegistrationRateLimited(
  registrations: Array<{ timestamp: number }>
): boolean {
  const cutoff = Date.now() - RATE_LIMITS.registration.windowMs;
  const recent = registrations.filter((r) => r.timestamp > cutoff);
  return recent.length >= RATE_LIMITS.registration.maxPerHour;
}

/**
 * Validate password strength
 *
 * Requirements: 13.12
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) errors.push("Şifre en az 8 karakter olmalıdır");
  if (!/[A-Z]/.test(password)) errors.push("En az 1 büyük harf gereklidir");
  if (!/[0-9]/.test(password)) errors.push("En az 1 rakam gereklidir");

  return { valid: errors.length === 0, errors };
}

/**
 * Sanitize text input to prevent XSS
 *
 * Requirements: 13.10, 13.11
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Check if text contains XSS patterns
 *
 * Requirements: 13.11
 */
export function containsXSS(input: string): boolean {
  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,  // onclick=, onload=, etc.
    /<iframe/i,
    /<object/i,
    /eval\s*\(/i,
  ];
  return xssPatterns.some((p) => p.test(input));
}

/**
 * Check if game action is within rate limit
 *
 * Requirements: 13.9
 */
export function isGameActionRateLimited(
  gameType: 'slot' | 'blackjack',
  lastActionAt: number
): boolean {
  const minIntervalMs =
    gameType === 'slot'
      ? Math.floor(1000 / RATE_LIMITS.gameActions.slotSpinPerSecond)
      : Math.floor(1000 / RATE_LIMITS.gameActions.blackjackActionPerSecond);

  return Date.now() - lastActionAt < minIntervalMs;
}
