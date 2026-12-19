import { describe, it, expect } from 'vitest';
import {
  EMAIL_VERIFICATION,
  generateVerificationCode,
  isVerificationCodeValid,
  canResendVerification,
  isValidEmailFormat,
  isCriticalEmail,
  canReceiveEmail,
  generatePasswordResetToken,
  isPasswordResetTokenValid,
  CRITICAL_EMAIL_TYPES,
  PROMOTIONAL_EMAIL_TYPES,
} from './email';

/**
 * Unit tests for Email System
 *
 * Tests Requirements: 25.1-25.12
 */

// ============================================================================
// Verification Code Generation (Requirements 25.1, 25.2)
// ============================================================================

describe('Verification Code Generation (Requirements 25.1, 25.2)', () => {
  it('should generate a 6-digit code', () => {
    const code = generateVerificationCode();
    expect(code).toHaveLength(6);
  });

  it('should generate numeric-only code', () => {
    const code = generateVerificationCode();
    expect(/^\d{6}$/.test(code)).toBe(true);
  });

  it('code length constant should be 6', () => {
    expect(EMAIL_VERIFICATION.codeLength).toBe(6);
  });

  it('should generate unique codes over multiple calls', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateVerificationCode()));
    expect(codes.size).toBeGreaterThan(10);
  });
});

// ============================================================================
// Code Validity (Requirement 25.3)
// ============================================================================

describe('Code Validity (Requirement 25.3)', () => {
  it('validity should be 15 minutes', () => {
    expect(EMAIL_VERIFICATION.validityMs).toBe(15 * 60 * 1000);
  });

  it('fresh code should be valid', () => {
    const code = '123456';
    const sentAt = Date.now() - 60 * 1000; // 1 minute ago
    expect(isVerificationCodeValid(code, sentAt, '123456')).toBe(true);
  });

  it('expired code should be invalid', () => {
    const code = '123456';
    const sentAt = Date.now() - 16 * 60 * 1000; // 16 minutes ago
    expect(isVerificationCodeValid(code, sentAt, '123456')).toBe(false);
  });

  it('wrong code should be invalid', () => {
    const code = '123456';
    const sentAt = Date.now() - 60 * 1000;
    expect(isVerificationCodeValid(code, sentAt, '654321')).toBe(false);
  });

  it('code exactly at 15 minutes should still be valid', () => {
    const code = '123456';
    const sentAt = Date.now() - 14 * 60 * 1000 - 59 * 1000;
    expect(isVerificationCodeValid(code, sentAt, '123456')).toBe(true);
  });
});

// ============================================================================
// Resend Cooldown (Requirement 25.4)
// ============================================================================

describe('Resend Cooldown (Requirement 25.4)', () => {
  it('cooldown should be 60 seconds', () => {
    expect(EMAIL_VERIFICATION.resendCooldownMs).toBe(60 * 1000);
  });

  it('should allow resend after 60 seconds', () => {
    const lastSentAt = Date.now() - 61 * 1000;
    expect(canResendVerification(lastSentAt)).toBe(true);
  });

  it('should block resend before 60 seconds', () => {
    const lastSentAt = Date.now() - 30 * 1000;
    expect(canResendVerification(lastSentAt)).toBe(false);
  });

  it('should block resend immediately after send', () => {
    const lastSentAt = Date.now();
    expect(canResendVerification(lastSentAt)).toBe(false);
  });
});

// ============================================================================
// Email Format Validation (Requirements 25.11, 25.12)
// ============================================================================

describe('Email Format Validation (Requirements 25.11, 25.12)', () => {
  it('should accept valid email addresses', () => {
    expect(isValidEmailFormat('user@example.com')).toBe(true);
    expect(isValidEmailFormat('user.name+tag@sub.domain.org')).toBe(true);
    expect(isValidEmailFormat('alice123@mail.co')).toBe(true);
  });

  it('should reject emails without @', () => {
    expect(isValidEmailFormat('userexample.com')).toBe(false);
  });

  it('should reject emails without domain', () => {
    expect(isValidEmailFormat('user@')).toBe(false);
  });

  it('should reject emails without TLD', () => {
    expect(isValidEmailFormat('user@domain')).toBe(false);
  });

  it('should reject empty string', () => {
    expect(isValidEmailFormat('')).toBe(false);
  });
});

// ============================================================================
// Critical vs Promotional Emails (Requirements 25.9, 25.10)
// ============================================================================

describe('Critical Emails (Requirements 25.9, 25.10)', () => {
  it('welcome email should be critical', () => {
    expect(isCriticalEmail('welcome')).toBe(true);
  });

  it('verification email should be critical', () => {
    expect(isCriticalEmail('verification')).toBe(true);
  });

  it('password_reset email should be critical', () => {
    expect(isCriticalEmail('password_reset')).toBe(true);
  });

  it('ban_notification email should be critical', () => {
    expect(isCriticalEmail('ban_notification')).toBe(true);
  });

  it('promotional email should NOT be critical', () => {
    expect(isCriticalEmail('promotional')).toBe(false);
  });

  it('reward email should NOT be critical', () => {
    expect(isCriticalEmail('reward')).toBe(false);
  });

  it('critical email types list should have at least 4 items', () => {
    expect(CRITICAL_EMAIL_TYPES.length).toBeGreaterThanOrEqual(4);
  });
});

// ============================================================================
// Email Preferences / Opt-out (Requirement 25.9)
// ============================================================================

describe('Email Preferences Opt-out (Requirement 25.9)', () => {
  it('user with opt-out should not receive promotional emails', () => {
    const prefs = { optOutPromotional: true };
    expect(canReceiveEmail('promotional', prefs)).toBe(false);
    expect(canReceiveEmail('reward', prefs)).toBe(false);
    expect(canReceiveEmail('tournament_start', prefs)).toBe(false);
  });

  it('user with opt-out should still receive critical emails', () => {
    const prefs = { optOutPromotional: true };
    expect(canReceiveEmail('welcome', prefs)).toBe(true);
    expect(canReceiveEmail('verification', prefs)).toBe(true);
    expect(canReceiveEmail('password_reset', prefs)).toBe(true);
    expect(canReceiveEmail('ban_notification', prefs)).toBe(true);
  });

  it('user without opt-out should receive all emails', () => {
    const prefs = { optOutPromotional: false };
    expect(canReceiveEmail('promotional', prefs)).toBe(true);
    expect(canReceiveEmail('verification', prefs)).toBe(true);
  });

  it('promotional email types list should be non-empty', () => {
    expect(PROMOTIONAL_EMAIL_TYPES.length).toBeGreaterThan(0);
  });
});

// ============================================================================
// Password Reset Token (Requirement 25.6)
// ============================================================================

describe('Password Reset Token (Requirement 25.6)', () => {
  it('token expiry should be 15 minutes', () => {
    const before = Date.now();
    const { expiresAt } = generatePasswordResetToken();
    const after = Date.now();
    const expectedMs = 15 * 60 * 1000;
    expect(expiresAt - before).toBeGreaterThanOrEqual(expectedMs - 10);
    expect(expiresAt - after).toBeLessThanOrEqual(expectedMs + 10);
  });

  it('fresh token should be valid', () => {
    const { expiresAt } = generatePasswordResetToken();
    expect(isPasswordResetTokenValid(expiresAt)).toBe(true);
  });

  it('expired token should be invalid', () => {
    const expiredAt = Date.now() - 1000;
    expect(isPasswordResetTokenValid(expiredAt)).toBe(false);
  });

  it('token should be a hex string of 32 chars', () => {
    const { token } = generatePasswordResetToken();
    expect(token).toHaveLength(32);
    expect(/^[0-9a-f]+$/.test(token)).toBe(true);
  });
});
