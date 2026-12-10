import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ORIGINAL_SECRET = process.env.JWT_SECRET;

beforeEach(() => {
  delete process.env.JWT_SECRET;
  // Clear vitest module cache for auth module
  vi.resetModules();
});

afterEach(() => {
  if (ORIGINAL_SECRET) {
    process.env.JWT_SECRET = ORIGINAL_SECRET;
  } else {
    delete process.env.JWT_SECRET;
  }
  vi.resetModules();
});

describe('JWT_SECRET requirement', () => {
  it('throws when JWT_SECRET is not set', async () => {
    await expect(import('./auth')).rejects.toThrow(
      'JWT_SECRET environment variable is required'
    );
  });

  it('loads successfully when JWT_SECRET is set', async () => {
    process.env.JWT_SECRET = 'test-secret-key-for-unit-tests';
    const mod = await import('./auth');
    expect(mod.signSession).toBeDefined();
    expect(mod.verifySession).toBeDefined();
  });
});
