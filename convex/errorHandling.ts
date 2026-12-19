/**
 * Error Handling and Logging System
 *
 * Pure functions for error classification, retry logic,
 * user-friendly messages and logging utilities.
 *
 * Requirements: 23.1-23.13
 */

export type ErrorType =
  | 'validation'
  | 'auth'
  | 'not_found'
  | 'rate_limit'
  | 'server'
  | 'network'
  | 'game'
  | 'payment';

export interface AppError {
  type: ErrorType;
  message: string;
  userMessage: string;
  timestamp: number;
  context?: Record<string, unknown>;
  stack?: string;
}

/**
 * User-friendly error messages (Requirements 23.1, 23.2)
 */
const USER_MESSAGES: Record<ErrorType, string> = {
  validation: 'Girdiğiniz bilgileri kontrol edin.',
  auth: 'Oturum açmanız gerekiyor.',
  not_found: 'Aradığınız içerik bulunamadı.',
  rate_limit: 'Çok fazla istek gönderdiniz. Lütfen biraz bekleyin.',
  server: 'Bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
  network: 'Bağlantı sorunu yaşandı. İnternet bağlantınızı kontrol edin.',
  game: 'Oyun sırasında bir hata oluştu.',
  payment: 'İşlem gerçekleştirilemedi.',
};

/**
 * Create a structured app error
 */
export function createError(
  type: ErrorType,
  message: string,
  context?: Record<string, unknown>
): AppError {
  return {
    type,
    message,
    userMessage: USER_MESSAGES[type],
    timestamp: Date.now(),
    context,
  };
}

/**
 * Get user-friendly message for an error type
 * Requirements: 23.2
 */
export function getUserFriendlyMessage(type: ErrorType): string {
  return USER_MESSAGES[type];
}

/**
 * Classify an error from its message/code
 * Requirements: 23.1
 */
export function classifyError(error: Error | string): ErrorType {
  const msg = typeof error === 'string' ? error : error.message;
  const lower = msg.toLowerCase();

  if (lower.includes('unauthorized') || lower.includes('oturum')) return 'auth';
  if (lower.includes('not found') || lower.includes('bulunamadı')) return 'not_found';
  if (lower.includes('rate limit') || lower.includes('limit')) return 'rate_limit';
  if (lower.includes('validation') || lower.includes('geçersiz')) return 'validation';
  if (lower.includes('network') || lower.includes('bağlantı')) return 'network';
  if (lower.includes('game') || lower.includes('oyun')) return 'game';
  return 'server';
}

/**
 * Retry logic with exponential backoff
 * Requirements: 23.13
 */
export interface RetryConfig {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  baseDelayMs: 500,
  maxDelayMs: 5000,
};

/**
 * Calculate delay for retry attempt (exponential backoff)
 * Requirements: 23.13
 */
export function getRetryDelay(attempt: number, config: RetryConfig = DEFAULT_RETRY_CONFIG): number {
  const delay = config.baseDelayMs * Math.pow(2, attempt - 1);
  return Math.min(delay, config.maxDelayMs);
}

/**
 * Determine if an error type should be retried
 * Requirements: 23.13
 */
export function shouldRetry(type: ErrorType): boolean {
  return ['server', 'network'].includes(type);
}

/**
 * Log retention policy in days
 * Requirements: 23.8, 23.9
 */
export const LOG_RETENTION = {
  errorLogs: 90,       // days
  transactionLogs: 365, // 1 year
  activityLogs: 90,
} as const;

/**
 * Check if a log entry is within retention period
 */
export function isWithinRetention(
  logType: keyof typeof LOG_RETENTION,
  createdAt: number
): boolean {
  const retentionMs = LOG_RETENTION[logType] * 24 * 60 * 60 * 1000;
  return Date.now() - createdAt < retentionMs;
}

/**
 * Is error critical (should notify admins)
 * Requirements: 23.3
 */
export function isCriticalError(type: ErrorType): boolean {
  return type === 'server' || type === 'payment';
}
