import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  isTokenRevoked,
  revokeToken,
  revokeAllUserTokens,
  isSessionRevoked,
  cleanupExpiredRevocations,
} from './session-revocation';

beforeEach(() => {
  vi.resetModules();
});

describe('session revocation (JTI blocklist)', () => {
  it('allows non-revoked tokens', () => {
    expect(isTokenRevoked('active-jti-123')).toBe(false);
  });

  it('detects revoked tokens', () => {
    revokeToken('revoked-jti-456');
    expect(isTokenRevoked('revoked-jti-456')).toBe(true);
  });

  it('does not affect other tokens when one is revoked', () => {
    revokeToken('revoked-jti-789');
    expect(isTokenRevoked('active-jti-789')).toBe(false);
  });

  it('revokes all tokens for a user', () => {
    revokeAllUserTokens('user-abc');
    expect(isSessionRevoked('user-abc', 'session-1')).toBe(true);
    expect(isSessionRevoked('user-abc', 'session-2')).toBe(true);
    expect(isSessionRevoked('user-xyz', 'session-1')).toBe(false);
  });

  it('cleans up expired revocations', async () => {
    revokeToken('short-lived-jti', 1); // 1ms TTL
    expect(isTokenRevoked('short-lived-jti')).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 10));
    cleanupExpiredRevocations();
    expect(isTokenRevoked('short-lived-jti')).toBe(false);
  });
});
