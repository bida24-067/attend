import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

beforeEach(() => {
  process.env.ENCRYPTION_KEY = 'test-encryption-key-32-bytes-long!!';
  vi.resetModules();
});

afterEach(() => {
  if (ORIGINAL_KEY) {
    process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
  } else {
    delete process.env.ENCRYPTION_KEY;
  }
  vi.resetModules();
});

describe('field-level encryption', () => {
  it('encrypts and decrypts a string correctly', async () => {
    const { encryptField, decryptField } = await import('./encryption');

    const plaintext = 'sensitive-email@example.com';
    const encrypted = await encryptField(plaintext);
    expect(encrypted).not.toBe(plaintext);
    expect(encrypted).not.toContain(plaintext);

    const decrypted = await decryptField(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it('produces different ciphertext for the same plaintext (IV randomization)', async () => {
    const { encryptField } = await import('./encryption');

    const plaintext = 'same-plaintext';
    const encrypted1 = await encryptField(plaintext);
    const encrypted2 = await encryptField(plaintext);
    expect(encrypted1).not.toBe(encrypted2);
  });

  it('fails to decrypt with wrong key', async () => {
    const { encryptField } = await import('./encryption');

    const encrypted = await encryptField('test-data');

    // Change the key and try to decrypt
    process.env.ENCRYPTION_KEY = 'different-key-32-bytes-long!!';
    vi.resetModules();
    const { decryptField } = await import('./encryption');

    await expect(decryptField(encrypted)).rejects.toThrow();
  });

  it('throws when ENCRYPTION_KEY is not set', async () => {
    delete process.env.ENCRYPTION_KEY;
    vi.resetModules();
    await expect(import('./encryption')).rejects.toThrow(
      'ENCRYPTION_KEY environment variable is required'
    );
  });
});
