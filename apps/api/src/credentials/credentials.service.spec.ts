import { randomBytes } from 'node:crypto';
import {
  decryptSecret,
  deriveAesKey,
  encryptSecret,
} from './credentials.service';

describe('Credentials AES-256-GCM encryption', () => {
  it('encrypts and decrypts secrets with base64 32-byte key', () => {
    const key = deriveAesKey(randomBytes(32).toString('base64'));
    const encrypted = encryptSecret('sk-secret-token-123', key);

    expect(encrypted.encryptedVal).not.toContain('sk-secret-token-123');
    expect(decryptSecret(encrypted, key)).toBe('sk-secret-token-123');
  });

  it('fails to decrypt with the wrong key or tampered authTag', () => {
    const keyA = deriveAesKey('secret-key-alpha');
    const keyB = deriveAesKey('secret-key-beta');
    const encrypted = encryptSecret('top-secret', keyA);

    expect(() => decryptSecret(encrypted, keyB)).toThrow();
  });
});
