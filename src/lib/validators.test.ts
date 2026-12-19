import { describe, it, expect } from 'vitest';
import { validatePassword, getPasswordStrength, validateEmail, validateUsername } from './validators';

describe('Password Validation (Requirements 1.4, 1.6)', () => {
  describe('validatePassword', () => {
    it('should reject passwords shorter than 8 characters', () => {
      const result = validatePassword('Pass1');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Şifre en az 8 karakter olmalıdır');
    });

    it('should reject passwords without uppercase letters', () => {
      const result = validatePassword('password123');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Şifre en az 1 büyük harf içermelidir');
    });

    it('should reject passwords without numbers', () => {
      const result = validatePassword('Password');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Şifre en az 1 rakam içermelidir');
    });

    it('should accept valid passwords with 8+ chars, 1 uppercase, 1 number', () => {
      const result = validatePassword('Password1');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should accept passwords with special characters', () => {
      const result = validatePassword('Password1!@#');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should accept passwords with multiple uppercase and numbers', () => {
      const result = validatePassword('MyPassword123');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should accept exactly 8 character passwords meeting requirements', () => {
      const result = validatePassword('Pass1234');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

  describe('getPasswordStrength', () => {
    it('should return weak for simple passwords', () => {
      expect(getPasswordStrength('Pass12')).toBe('weak');
      expect(getPasswordStrength('abc123')).toBe('weak');
    });

    it('should return medium for moderately complex passwords', () => {
      expect(getPasswordStrength('Pass1234')).toBe('medium');
      expect(getPasswordStrength('Password123')).toBe('medium');
    });

    it('should return strong for complex passwords', () => {
      expect(getPasswordStrength('MyP@ssw0rd123!')).toBe('strong');
      expect(getPasswordStrength('VerySecurePassword123!')).toBe('strong');
    });
  });
});

describe('Email Validation', () => {
  describe('validateEmail', () => {
    it('should reject invalid email formats', () => {
      const invalidEmails = [
        'notanemail',
        '@example.com',
        'user@',
        'user@.com',
        'user @example.com',
      ];

      invalidEmails.forEach(email => {
        const result = validateEmail(email);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Geçersiz email adresi');
      });
    });

    it('should accept valid email formats', () => {
      const validEmails = [
        'user@example.com',
        'test.user@example.com',
        'user+tag@example.co.uk',
        'user123@test-domain.com',
      ];

      validEmails.forEach(email => {
        const result = validateEmail(email);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      });
    });
  });
});

describe('Username Validation (Requirement 15.13)', () => {
  describe('validateUsername', () => {
    it('should reject usernames shorter than 3 characters', () => {
      const result = validateUsername('ab');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Kullanıcı adı en az 3 karakter olmalıdır');
    });

    it('should reject usernames longer than 20 characters', () => {
      const result = validateUsername('a'.repeat(21));
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Kullanıcı adı en fazla 20 karakter olabilir');
    });

    it('should reject usernames with banned words', () => {
      const bannedUsernames = [
        'admin',
        'Admin123',
        'moderator',
        'mod_user',
        'system',
        'justzroyale',
        'coinrush',
      ];

      bannedUsernames.forEach(username => {
        const result = validateUsername(username);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Bu kullanıcı adı kullanılamaz');
      });
    });

    it('should reject usernames containing "allah" with specific message', () => {
      const allahUsernames = ['allah', 'Allah', 'ALLAH', 'allahuser', 'myallah', 'xallahy'];
      allahUsernames.forEach(username => {
        const result = validateUsername(username);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Bu isim alınamaz');
      });
    });

    it('should accept valid usernames', () => {
      const validUsernames = [
        'user123',
        'player',
        'gamer_pro',
        'test_user',
        'JohnDoe',
      ];

      validUsernames.forEach(username => {
        const result = validateUsername(username);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
      });
    });

    it('should accept usernames with exactly 3 characters', () => {
      const result = validateUsername('abc');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should accept usernames with exactly 20 characters', () => {
      const result = validateUsername('a'.repeat(20));
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });
});
