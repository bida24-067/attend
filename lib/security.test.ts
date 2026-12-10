import { describe, it, expect, beforeEach } from 'vitest';
import {
  recordFailedAttempt,
  clearFailedAttempts,
  isRateLimited,
  resetStoreForTesting,
  validatePassword,
  LOCKOUT_MAX_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  RATE_LIMIT_MAX,
} from './security';

beforeEach(() => {
  resetStoreForTesting();
});

describe('rate limiting', () => {
  it('allows requests under the rate limit', () => {
    const result = isRateLimited('192.168.1.1');
    expect(result.limited).toBe(false);
    expect(result.remaining).toBe(RATE_LIMIT_MAX - 1);
  });

  it('blocks requests after exceeding the rate limit', () => {
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      isRateLimited('192.168.1.2');
    }
    const result = isRateLimited('192.168.1.2');
    expect(result.limited).toBe(true);
    expect(result.remaining).toBe(0);
  });

  it('tracks rate limits per IP independently', () => {
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      isRateLimited('192.168.1.3');
    }
    // Different IP should still be allowed
    const result = isRateLimited('192.168.1.4');
    expect(result.limited).toBe(false);
  });
});

describe('account lockout', () => {
  it('allows attempts under the lockout threshold', () => {
    const result = recordFailedAttempt('192.168.1.5', 'user@example.com');
    expect(result.locked).toBe(false);
    expect(result.remainingAttempts).toBe(LOCKOUT_MAX_ATTEMPTS - 1);
  });

  it('locks after max failed attempts', () => {
    for (let i = 0; i < LOCKOUT_MAX_ATTEMPTS; i++) {
      recordFailedAttempt('192.168.1.6', 'user@example.com');
    }
    const result = recordFailedAttempt('192.168.1.6', 'user@example.com');
    expect(result.locked).toBe(true);
    expect(result.lockedUntil).toBeDefined();
    expect(result.remainingAttempts).toBe(0);
  });

  it('clears failed attempts on successful login', () => {
    const ip = '192.168.1.7';
    const identifier = 'user@example.com';
    for (let i = 0; i < LOCKOUT_MAX_ATTEMPTS; i++) {
      recordFailedAttempt(ip, identifier);
    }
    clearFailedAttempts(ip, identifier);
    const result = recordFailedAttempt(ip, identifier);
    expect(result.locked).toBe(false);
    expect(result.remainingAttempts).toBe(LOCKOUT_MAX_ATTEMPTS - 1);
  });

  it('tracks lockout per identifier independently', () => {
    const ip = '192.168.1.8';
    for (let i = 0; i < LOCKOUT_MAX_ATTEMPTS; i++) {
      recordFailedAttempt(ip, 'user1@example.com');
    }
    // Different identifier on same IP should still be allowed
    const result = recordFailedAttempt(ip, 'user2@example.com');
    expect(result.locked).toBe(false);
  });
});

describe('lockout duration', () => {
  it('sets lockedUntil to approximately 30 minutes from now', () => {
    const now = Date.now();
    for (let i = 0; i < LOCKOUT_MAX_ATTEMPTS; i++) {
      recordFailedAttempt('192.168.1.9', 'user@example.com');
    }
    const result = recordFailedAttempt('192.168.1.9', 'user@example.com');
    expect(result.lockedUntil).toBeGreaterThanOrEqual(now + LOCKOUT_DURATION_MS - 1000);
    expect(result.lockedUntil).toBeLessThanOrEqual(now + LOCKOUT_DURATION_MS + 1000);
  });
});

describe('password complexity', () => {
  it('accepts a valid password', () => {
    const result = validatePassword('SecurePass1');
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects password shorter than 8 characters', () => {
    const result = validatePassword('Abc123!');
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Password must be at least 8 characters long.');
  });

  it('rejects password without uppercase', () => {
    const result = validatePassword('securepass1');
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one uppercase letter.');
  });

  it('rejects password without lowercase', () => {
    const result = validatePassword('SECUREPASS1');
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one lowercase letter.');
  });

  it('rejects password without digit', () => {
    const result = validatePassword('SecurePass');
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Password must contain at least one digit.');
  });

  it('collects all validation errors at once', () => {
    const result = validatePassword('short');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(1);
  });
});
