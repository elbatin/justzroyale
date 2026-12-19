import { describe, it, expect } from 'vitest';
import {
  createError,
  getUserFriendlyMessage,
  classifyError,
  getRetryDelay,
  shouldRetry,
  isWithinRetention,
  isCriticalError,
  DEFAULT_RETRY_CONFIG,
  LOG_RETENTION,
} from './errorHandling';

/**
 * Unit tests for Error Handling System
 *
 * Tests Requirements: 23.1-23.13
 */

// ============================================================================
// Error Classification (Requirement 23.1)
// ============================================================================

describe('Error Classification (Requirement 23.1)', () => {
  it('should classify unauthorized error as auth', () => {
    expect(classifyError('unauthorized')).toBe('auth');
    expect(classifyError('oturum açmanız gerekiyor')).toBe('auth');
  });

  it('should classify not found error', () => {
    expect(classifyError('not found')).toBe('not_found');
    expect(classifyError('kullanıcı bulunamadı')).toBe('not_found');
  });

  it('should classify rate limit error', () => {
    expect(classifyError('rate limit exceeded')).toBe('rate_limit');
  });

  it('should classify validation error', () => {
    expect(classifyError('validation failed')).toBe('validation');
    expect(classifyError('geçersiz değer')).toBe('validation');
  });

  it('should classify network error', () => {
    expect(classifyError('network error')).toBe('network');
    expect(classifyError('bağlantı sorunu')).toBe('network');
  });

  it('should default to server error for unknown messages', () => {
    expect(classifyError('something unexpected happened')).toBe('server');
  });

  it('should classify game error', () => {
    expect(classifyError('game session failed')).toBe('game');
    expect(classifyError('oyun hatası')).toBe('game');
  });
});

// ============================================================================
// User-Friendly Messages (Requirement 23.2)
// ============================================================================

describe('User-Friendly Messages (Requirement 23.2)', () => {
  it('should return non-technical message for server error', () => {
    const msg = getUserFriendlyMessage('server');
    expect(msg).not.toContain('stack');
    expect(msg).not.toContain('Error');
    expect(msg.length).toBeGreaterThan(0);
  });

  it('should return Turkish user-friendly messages', () => {
    const authMsg = getUserFriendlyMessage('auth');
    const notFoundMsg = getUserFriendlyMessage('not_found');
    const rateLimitMsg = getUserFriendlyMessage('rate_limit');

    expect(authMsg.length).toBeGreaterThan(0);
    expect(notFoundMsg.length).toBeGreaterThan(0);
    expect(rateLimitMsg.length).toBeGreaterThan(0);
  });

  it('createError should include userMessage', () => {
    const err = createError('auth', 'Unauthorized');
    expect(err.userMessage).toBeTruthy();
    expect(err.userMessage).not.toBe(err.message);
  });

  it('createError should include timestamp', () => {
    const before = Date.now();
    const err = createError('server', 'Test error');
    const after = Date.now();
    expect(err.timestamp).toBeGreaterThanOrEqual(before);
    expect(err.timestamp).toBeLessThanOrEqual(after);
  });
});

// ============================================================================
// Retry Logic (Requirement 23.13)
// ============================================================================

describe('Retry Logic (Requirement 23.13)', () => {
  it('max retry attempts should be 3', () => {
    expect(DEFAULT_RETRY_CONFIG.maxAttempts).toBe(3);
  });

  it('should calculate exponential backoff delays', () => {
    const delay1 = getRetryDelay(1);
    const delay2 = getRetryDelay(2);
    const delay3 = getRetryDelay(3);
    expect(delay2).toBeGreaterThan(delay1);
    expect(delay3).toBeGreaterThan(delay2);
  });

  it('delay should not exceed maxDelayMs', () => {
    const delay = getRetryDelay(10);
    expect(delay).toBeLessThanOrEqual(DEFAULT_RETRY_CONFIG.maxDelayMs);
  });

  it('server errors should be retried', () => {
    expect(shouldRetry('server')).toBe(true);
    expect(shouldRetry('network')).toBe(true);
  });

  it('auth and validation errors should not be retried', () => {
    expect(shouldRetry('auth')).toBe(false);
    expect(shouldRetry('validation')).toBe(false);
    expect(shouldRetry('not_found')).toBe(false);
  });

  it('first retry delay should be base delay', () => {
    expect(getRetryDelay(1)).toBe(DEFAULT_RETRY_CONFIG.baseDelayMs);
  });

  it('second retry delay should be 2x base delay', () => {
    expect(getRetryDelay(2)).toBe(DEFAULT_RETRY_CONFIG.baseDelayMs * 2);
  });
});

// ============================================================================
// Log Retention (Requirements 23.8, 23.9)
// ============================================================================

describe('Log Retention (Requirements 23.8, 23.9)', () => {
  it('error logs should be retained for 90 days', () => {
    expect(LOG_RETENTION.errorLogs).toBe(90);
  });

  it('transaction logs should be retained for 1 year (365 days)', () => {
    expect(LOG_RETENTION.transactionLogs).toBe(365);
  });

  it('log within retention should return true', () => {
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    expect(isWithinRetention('errorLogs', oneDayAgo)).toBe(true);
  });

  it('log older than retention should return false', () => {
    const ninetyOneDaysAgo = Date.now() - 91 * 24 * 60 * 60 * 1000;
    expect(isWithinRetention('errorLogs', ninetyOneDaysAgo)).toBe(false);
  });

  it('transaction log within 1 year should be retained', () => {
    const sixMonthsAgo = Date.now() - 180 * 24 * 60 * 60 * 1000;
    expect(isWithinRetention('transactionLogs', sixMonthsAgo)).toBe(true);
  });

  it('transaction log older than 1 year should not be retained', () => {
    const thirteenMonthsAgo = Date.now() - 400 * 24 * 60 * 60 * 1000;
    expect(isWithinRetention('transactionLogs', thirteenMonthsAgo)).toBe(false);
  });
});

// ============================================================================
// Critical Error Detection (Requirement 23.3)
// ============================================================================

describe('Critical Error Detection (Requirement 23.3)', () => {
  it('server error should be critical', () => {
    expect(isCriticalError('server')).toBe(true);
  });

  it('payment error should be critical', () => {
    expect(isCriticalError('payment')).toBe(true);
  });

  it('non-critical errors should not trigger admin notification', () => {
    expect(isCriticalError('validation')).toBe(false);
    expect(isCriticalError('not_found')).toBe(false);
    expect(isCriticalError('rate_limit')).toBe(false);
    expect(isCriticalError('auth')).toBe(false);
  });
});
