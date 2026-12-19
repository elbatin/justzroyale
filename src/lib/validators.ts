/**
 * Client-side validation utilities
 * 
 * These validators provide immediate feedback to users before
 * submitting data to the server. Server-side validation is still
 * performed for security.
 */

/**
 * Validate password requirements
 * 
 * Requirements (1.4):
 * - Minimum 8 characters
 * - At least 1 uppercase letter
 * - At least 1 number
 * 
 * @param password - The password to validate
 * @returns Object with isValid flag and error message if invalid
 */
export function validatePassword(password: string): {
  isValid: boolean;
  error?: string;
} {
  if (password.length < 8) {
    return {
      isValid: false,
      error: "Şifre en az 8 karakter olmalıdır",
    };
  }

  if (!/[A-Z]/.test(password)) {
    return {
      isValid: false,
      error: "Şifre en az 1 büyük harf içermelidir",
    };
  }

  if (!/[0-9]/.test(password)) {
    return {
      isValid: false,
      error: "Şifre en az 1 rakam içermelidir",
    };
  }

  return { isValid: true };
}

/**
 * Get password strength indicator
 * 
 * @param password - The password to check
 * @returns Strength level: 'weak', 'medium', 'strong'
 */
export function getPasswordStrength(password: string): 'weak' | 'medium' | 'strong' {
  let strength = 0;

  // Length check
  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;

  // Character variety checks
  if (/[a-z]/.test(password)) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^a-zA-Z0-9]/.test(password)) strength++; // Special characters

  if (strength <= 3) return 'weak';
  if (strength <= 5) return 'medium';
  return 'strong';
}

/**
 * Validate email format
 * 
 * @param email - The email to validate
 * @returns Object with isValid flag and error message if invalid
 */
export function validateEmail(email: string): {
  isValid: boolean;
  error?: string;
} {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!emailRegex.test(email)) {
    return {
      isValid: false,
      error: "Geçersiz email adresi",
    };
  }

  return { isValid: true };
}

/**
 * Validate username
 * 
 * Requirements (15.13):
 * - 3-20 characters
 * - No banned words (admin, mod, system, etc.)
 * 
 * @param username - The username to validate
 * @returns Object with isValid flag and error message if invalid
 */
export function validateUsername(username: string): {
  isValid: boolean;
  error?: string;
} {
  if (username.length < 3) {
    return {
      isValid: false,
      error: "Kullanıcı adı en az 3 karakter olmalıdır",
    };
  }

  if (username.length > 20) {
    return {
      isValid: false,
      error: "Kullanıcı adı en fazla 20 karakter olabilir",
    };
  }

  // Check for banned words
  const lowerUsername = username.toLowerCase();

  if (lowerUsername.includes("allah")) {
    return {
      isValid: false,
      error: "Bu isim alınamaz",
    };
  }

  const bannedWords = ["admin", "mod", "moderator", "system", "justzroyale", "coinrush"];
  for (const word of bannedWords) {
    if (lowerUsername.includes(word)) {
      return {
        isValid: false,
        error: "Bu kullanıcı adı kullanılamaz",
      };
    }
  }

  return { isValid: true };
}
