const ENCRYPTION_KEY_ENV = process.env.ENCRYPTION_KEY;
if (!ENCRYPTION_KEY_ENV) {
  throw new Error(
    'ENCRYPTION_KEY environment variable is required. Set it via `wrangler secret put ENCRYPTION_KEY`'
  );
}
// Use first 32 bytes for AES-256-GCM key
const ENCRYPTION_KEY = new TextEncoder().encode(
  ENCRYPTION_KEY_ENV.slice(0, 32).padEnd(32, '0')
);

export async function encryptField(plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey(
    'raw',
    ENCRYPTION_KEY,
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext)
  );
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return btoa(String.fromCharCode(...combined));
}

export async function decryptField(ciphertextB64: string): Promise<string> {
  const combined = new Uint8Array(
    atob(ciphertextB64).split('').map((c) => c.charCodeAt(0))
  );
  const iv = combined.slice(0, 12);
  const data = combined.slice(12);
  const key = await crypto.subtle.importKey(
    'raw',
    ENCRYPTION_KEY,
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );
  return new TextDecoder().decode(decrypted);
}
