interface AttemptRecord {
  count: number;
  firstFailedAt: number;
  lockedUntil: number;
}

const attemptStore = new Map<string, AttemptRecord>();
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 10;

function nowMs(): number {
  return Date.now();
}

function keyFor(ip: string, identifier?: string): string {
  return identifier ? `${ip}:${identifier}` : ip;
}

export function recordFailedAttempt(
  ip: string,
  identifier?: string
): { locked: boolean; lockedUntil?: number; remainingAttempts: number } {
  const key = keyFor(ip, identifier);
  const existing = attemptStore.get(key);
  const now = nowMs();

  // Clear expired lockouts
  if (existing && existing.lockedUntil > 0 && now > existing.lockedUntil) {
    attemptStore.delete(key);
    return recordFailedAttempt(ip, identifier);
  }

  // If currently locked, report locked
  if (existing && existing.lockedUntil > 0 && now <= existing.lockedUntil) {
    return {
      locked: true,
      lockedUntil: existing.lockedUntil,
      remainingAttempts: 0,
    };
  }

  const count = (existing?.count || 0) + 1;
  const record: AttemptRecord = {
    count,
    firstFailedAt: existing?.firstFailedAt || now,
    lockedUntil: 0,
  };

  if (count >= LOCKOUT_MAX_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION_MS;
    attemptStore.set(key, record);
    return {
      locked: true,
      lockedUntil: record.lockedUntil,
      remainingAttempts: 0,
    };
  }

  attemptStore.set(key, record);
  return {
    locked: false,
    remainingAttempts: LOCKOUT_MAX_ATTEMPTS - count,
  };
}

export function clearFailedAttempts(ip: string, identifier?: string): void {
  attemptStore.delete(keyFor(ip, identifier));
}

export function isRateLimited(ip: string): { limited: boolean; remaining: number } {
  const key = `rate:${ip}`;
  const existing = attemptStore.get(key);
  const now = nowMs();

  if (existing && now > existing.lockedUntil) {
    attemptStore.delete(key);
  }

  const record = existing || { count: 0, firstFailedAt: now, lockedUntil: 0 };
  if (!existing) {
    record.firstFailedAt = now;
  }

  if (record.count >= RATE_LIMIT_MAX) {
    return { limited: true, remaining: 0 };
  }

  record.count += 1;
  attemptStore.set(key, record);
  return { limited: false, remaining: RATE_LIMIT_MAX - record.count };
}

export function resetStoreForTesting(): void {
  attemptStore.clear();
}

export interface PasswordPolicyResult {
  valid: boolean;
  errors: string[];
}

export function validatePassword(password: string): PasswordPolicyResult {
  const errors: string[] = [];
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter.');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter.');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one digit.');
  }
  return { valid: errors.length === 0, errors };
}

export {
  LOCKOUT_MAX_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
};
