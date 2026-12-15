export const PASSWORD_EXPIRY_DAYS = 120; // ~4 months

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePasswordPolicy(password: string): PasswordValidationResult {
  const errors: string[] = [];
  if (password.length < 10) {
    errors.push('At least 10 characters long');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('At least one uppercase letter (A-Z)');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('At least one lowercase letter (a-z)');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('At least one number (0-9)');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('At least one special character (!@#$%^&*...)');
  }
  return { valid: errors.length === 0, errors };
}

export function isPasswordExpired(passwordChangedAt?: string | null): boolean {
  if (!passwordChangedAt) return true;
  const changedMs = new Date(passwordChangedAt).getTime();
  if (Number.isNaN(changedMs)) return true;
  const ageDays = (Date.now() - changedMs) / (1000 * 60 * 60 * 24);
  return ageDays >= PASSWORD_EXPIRY_DAYS;
}
