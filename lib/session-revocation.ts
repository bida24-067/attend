interface RevokedEntry {
  revokedAt: number;
  expiresAt: number;
  userId?: string;
}

// In-memory JTI blocklist (resets on deploy/restart)
// In production, this should be backed by D1 or KV for persistence across instances
const revokedTokens = new Map<string, RevokedEntry>();
const revokedUsers = new Map<string, number>(); // userId -> revokedAt timestamp

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (matches session lifetime)

export function revokeToken(
  jti: string,
  ttlMs: number = DEFAULT_TTL_MS,
  userId?: string
): void {
  const now = Date.now();
  revokedTokens.set(jti, {
    revokedAt: now,
    expiresAt: now + ttlMs,
    userId,
  });
}

export function isTokenRevoked(jti: string): boolean {
  const entry = revokedTokens.get(jti);
  if (!entry) return false;

  // Auto-cleanup expired entries
  if (Date.now() > entry.expiresAt) {
    revokedTokens.delete(jti);
    return false;
  }

  return true;
}

export function revokeAllUserTokens(userId: string): void {
  revokedUsers.set(userId, Date.now());
}

export function isSessionRevoked(userId: string, sessionId: string): boolean {
  return revokedUsers.has(userId);
}

export function cleanupExpiredRevocations(): void {
  const now = Date.now();
  for (const [jti, entry] of revokedTokens.entries()) {
    if (now > entry.expiresAt) {
      revokedTokens.delete(jti);
    }
  }
  // Clean up old user revocations (older than session lifetime)
  for (const [userId, revokedAt] of revokedUsers.entries()) {
    if (now > revokedAt + DEFAULT_TTL_MS) {
      revokedUsers.delete(userId);
    }
  }
}

export { DEFAULT_TTL_MS };
