import { describe, it, expect } from 'vitest';
import {
  RATE_LIMITS,
  getLoginLockoutMs,
  isLoginRateLimited,
  isRegistrationRateLimited,
  validatePasswordStrength,
  sanitizeText,
  containsXSS,
  isGameActionRateLimited,
} from './security';

/**
 * Unit tests for Security System
 *
 * Tests Requirements: 13.1-13.16
 */

// ============================================================================
// Login Rate Limiting (Requirements 13.3, 13.4, 13.5, 13.6)
// ============================================================================

describe('Login Rate Limiting (Requirements 13.3, 13.4, 13.5, 13.6)', () => {
  it('should allow login when under attempt limit', () => {
    const attempts = Array.from({ length: 9 }, (_, i) => ({
      timestamp: Date.now() - i * 1000,
    }));
    expect(isLoginRateLimited(attempts)).toBe(false);
  });

  it('should block login when at or above 10 attempts in 15 minutes', () => {
    const attempts = Array.from({ length: 10 }, (_, i) => ({
      timestamp: Date.now() - i * 1000,
    }));
    expect(isLoginRateLimited(attempts)).toBe(true);
  });

  it('should not count attempts outside the 15-minute window', () => {
    const oldAttempts = Array.from({ length: 10 }, (_, i) => ({
      timestamp: Date.now() - (20 * 60 * 1000) - i * 1000,
    }));
    expect(isLoginRateLimited(oldAttempts)).toBe(false);
  });

  it('max attempts should be 10 per 15 minutes', () => {
    expect(RATE_LIMITS.login.maxAttempts).toBe(10);
    expect(RATE_LIMITS.login.windowMs).toBe(15 * 60 * 1000);
  });
});

// ============================================================================
// Lockout Duration (Requirements 13.4, 13.5, 13.6)
// ============================================================================

describe('Lockout Duration (Requirements 13.4, 13.5, 13.6)', () => {
  it('5 failed attempts = 5 minute lockout', () => {
    expect(getLoginLockoutMs(5)).toBe(5 * 60 * 1000);
  });

  it('10 failed attempts = 30 minute lockout', () => {
    expect(getLoginLockoutMs(10)).toBe(30 * 60 * 1000);
  });

  it('20 failed attempts = 1 hour lockout', () => {
    expect(getLoginLockoutMs(20)).toBe(60 * 60 * 1000);
  });

  it('less than 5 failed attempts = no lockout', () => {
    expect(getLoginLockoutMs(0)).toBe(0);
    expect(getLoginLockoutMs(4)).toBe(0);
  });

  it('lockout escalates with more failures', () => {
    const lockout5 = getLoginLockoutMs(5);
    const lockout10 = getLoginLockoutMs(10);
    const lockout20 = getLoginLockoutMs(20);
    expect(lockout5).toBeLessThan(lockout10);
    expect(lockout10).toBeLessThan(lockout20);
  });
});

// ============================================================================
// Registration Rate Limiting (Requirement 13.7)
// ============================================================================

describe('Registration Rate Limiting (Requirement 13.7)', () => {
  it('should allow registration when under 5 per hour', () => {
    const registrations = Array.from({ length: 4 }, (_, i) => ({
      timestamp: Date.now() - i * 60000,
    }));
    expect(isRegistrationRateLimited(registrations)).toBe(false);
  });

  it('should block registration when at or above 5 per hour', () => {
    const registrations = Array.from({ length: 5 }, (_, i) => ({
      timestamp: Date.now() - i * 60000,
    }));
    expect(isRegistrationRateLimited(registrations)).toBe(true);
  });

  it('max registrations per hour should be 5', () => {
    expect(RATE_LIMITS.registration.maxPerHour).toBe(5);
  });
});

// ============================================================================
// API Rate Limiting (Requirement 13.8)
// ============================================================================

describe('API Rate Limiting (Requirement 13.8)', () => {
  it('max API requests per minute should be 100', () => {
    expect(RATE_LIMITS.api.maxPerMinute).toBe(100);
    expect(RATE_LIMITS.api.windowMs).toBe(60 * 1000);
  });
});

// ============================================================================
// Game Action Rate Limiting (Requirement 13.9)
// ============================================================================

describe('Game Action Rate Limiting (Requirement 13.9)', () => {
  it('slot: 1 spin/second — should block if last spin < 1 second ago', () => {
    const lastSpinMs = Date.now() - 500; // 500ms ago
    expect(isGameActionRateLimited('slot', lastSpinMs)).toBe(true);
  });

  it('slot: should allow if last spin >= 1 second ago', () => {
    const lastSpinMs = Date.now() - 1100; // 1.1 seconds ago
    expect(isGameActionRateLimited('slot', lastSpinMs)).toBe(false);
  });

  it('blackjack: 2 actions/second — should block if last action < 500ms ago', () => {
    const lastActionMs = Date.now() - 200; // 200ms ago
    expect(isGameActionRateLimited('blackjack', lastActionMs)).toBe(true);
  });

  it('blackjack: should allow if last action >= 500ms ago', () => {
    const lastActionMs = Date.now() - 600; // 600ms ago
    expect(isGameActionRateLimited('blackjack', lastActionMs)).toBe(false);
  });

  it('slot rate limit should be stricter than blackjack', () => {
    const slotInterval = Math.floor(1000 / RATE_LIMITS.gameActions.slotSpinPerSecond);
    const bjInterval = Math.floor(1000 / RATE_LIMITS.gameActions.blackjackActionPerSecond);
    expect(slotInterval).toBeGreaterThan(bjInterval);
  });
});

// ============================================================================
// Password Security (Requirement 13.12)
// ============================================================================

describe('Password Security (Requirement 13.12)', () => {
  it('should reject password shorter than 8 characters', () => {
    const result = validatePasswordStrength('Ab1');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('8 karakter'))).toBe(true);
  });

  it('should reject password without uppercase letter', () => {
    const result = validatePasswordStrength('password123');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('büyük harf'))).toBe(true);
  });

  it('should reject password without a digit', () => {
    const result = validatePasswordStrength('Password');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('rakam'))).toBe(true);
  });

  it('should accept valid password', () => {
    const result = validatePasswordStrength('Password1');
    expect(result.valid).toBe(true);
    expect(result.errors.length).toBe(0);
  });

  it('should accept complex passwords', () => {
    expect(validatePasswordStrength('MyStr0ng!Pass').valid).toBe(true);
    expect(validatePasswordStrength('SecurePass123').valid).toBe(true);
  });
});

// ============================================================================
// XSS Prevention (Requirements 13.10, 13.11)
// ============================================================================

describe('XSS Prevention (Requirements 13.10, 13.11)', () => {
  it('should detect script tags', () => {
    expect(containsXSS('<script>alert(1)</script>')).toBe(true);
  });

  it('should detect javascript: protocol', () => {
    expect(containsXSS('javascript:alert(1)')).toBe(true);
  });

  it('should detect inline event handlers', () => {
    expect(containsXSS('onload=alert(1)')).toBe(true);
    expect(containsXSS('onclick=evil()')).toBe(true);
  });

  it('should detect iframe tags', () => {
    expect(containsXSS('<iframe src="evil.com">')).toBe(true);
  });

  it('should allow safe text', () => {
    expect(containsXSS('Hello, world!')).toBe(false);
    expect(containsXSS('User name: Alice')).toBe(false);
    expect(containsXSS('Score: 1000 coins')).toBe(false);
  });

  it('sanitizeText should escape HTML entities', () => {
    const result = sanitizeText('<script>alert("xss")</script>');
    expect(result).not.toContain('<script>');
    expect(result).toContain('&lt;script&gt;');
  });

  it('sanitizeText should escape ampersands', () => {
    const result = sanitizeText('A & B');
    expect(result).toContain('&amp;');
  });

  it('sanitizeText should escape quotes', () => {
    const result = sanitizeText('"hello"');
    expect(result).toContain('&quot;');
  });
});
