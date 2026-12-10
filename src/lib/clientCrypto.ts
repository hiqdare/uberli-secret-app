// Browser-side encryption. The format (CryptoJS AES with a passphrase) stays unchanged so that
// links created before the move to Next.js keep working.
import CryptoJS from 'crypto-js';

/** 256-bit random key as hex; it travels only in the URL fragment, never to the server. */
export function generateKey(bytes = 32): string {
  const array = new Uint8Array(bytes);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function encryptSecret(plaintext: string, key: string): string {
  return CryptoJS.AES.encrypt(plaintext, key).toString();
}

/** Returns null when the key does not fit the ciphertext. */
export function decryptSecret(ciphertext: string, key: string): string | null {
  try {
    const plaintext = CryptoJS.AES.decrypt(ciphertext, key).toString(CryptoJS.enc.Utf8);
    return plaintext || null;
  } catch {
    return null;
  }
}
