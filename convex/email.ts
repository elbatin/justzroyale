/**
 * Email System - Verification & Notifications
 *
 * Pure logic for email verification codes, validation, and preferences.
 * Actual email sending happens via Convex actions (external service).
 *
 * Requirements: 25.1-25.12
 */

/**
 * Email verification constants
 */
export const EMAIL_VERIFICATION = {
  codeLength: 6,
  validityMs: 15 * 60 * 1000,        // 15 minutes
  resendCooldownMs: 60 * 1000,        // 60 seconds
  maxAttempts: 5,
} as const;

/**
 * Email types
 */
export type EmailType =
  | 'welcome'
  | 'verification'
  | 'password_reset'
  | 'tournament_start'
  | 'ban_notification'
  | 'reward'
  | 'promotional';

/**
 * Critical emails that cannot be unsubscribed from
 * Requirements: 25.9, 25.10
 */
export const CRITICAL_EMAIL_TYPES: EmailType[] = [
  'welcome',
  'verification',
  'password_reset',
  'ban_notification',
];

/**
 * Promotional emails that can be opted out of
 * Requirements: 25.9
 */
export const PROMOTIONAL_EMAIL_TYPES: EmailType[] = [
  'promotional',
  'reward',
  'tournament_start',
];

/**
 * Generate a 6-digit numeric verification code
 * Requirements: 25.1, 25.2
 */
export function generateVerificationCode(): string {
  // Use CSPRNG — Math.random() is not cryptographically secure
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  const code = 100000 + (array[0] % 900000);
  return code.toString();
}

/**
 * Check if a verification code is still valid (within 15 minutes)
 * Requirements: 25.3
 */
export function isVerificationCodeValid(
  code: string,
  sentAt: number,
  inputCode: string
): boolean {
  if (code !== inputCode) return false;
  return Date.now() - sentAt <= EMAIL_VERIFICATION.validityMs;
}

/**
 * Check if resend is allowed (60s cooldown)
 * Requirements: 25.4
 */
export function canResendVerification(lastSentAt: number): boolean {
  return Date.now() - lastSentAt >= EMAIL_VERIFICATION.resendCooldownMs;
}

/**
 * Validate email format
 * Requirements: 25.11, 25.12
 */
export function isValidEmailFormat(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
}

/**
 * Check if email type is critical (always sent, cannot unsubscribe)
 * Requirements: 25.9, 25.10
 */
export function isCriticalEmail(type: EmailType): boolean {
  return CRITICAL_EMAIL_TYPES.includes(type);
}

/**
 * Check if user can receive an email based on preferences
 * Requirements: 25.9
 */
export function canReceiveEmail(
  type: EmailType,
  preferences: { optOutPromotional?: boolean }
): boolean {
  if (isCriticalEmail(type)) return true;
  if (preferences.optOutPromotional && PROMOTIONAL_EMAIL_TYPES.includes(type)) {
    return false;
  }
  return true;
}

/**
 * Generate password reset token (simulated - would be a real random token)
 * Requirements: 25.6
 */
export function generatePasswordResetToken(): {
  token: string;
  expiresAt: number;
} {
  const token = Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
  return { token, expiresAt };
}

/**
 * Check if a password reset token is still valid
 * Requirements: 25.6
 */
export function isPasswordResetTokenValid(expiresAt: number): boolean {
  return Date.now() < expiresAt;
}
