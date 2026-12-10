import CryptoJS from 'crypto-js';
import { describe, expect, test } from 'vitest';
import { decryptSecret, encryptSecret, generateKey } from '../src/lib/clientCrypto';
import { isAllowedOrigin } from '../src/lib/cors';
import { clientIp, createRateLimiter } from '../src/lib/rateLimit';

describe('clientCrypto', () => {
  test('round trip with a 256-bit hex key', () => {
    const key = generateKey();
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(decryptSecret(encryptSecret('Hallo Welt äöü', key), key)).toBe('Hallo Welt äöü');
  });

  test('wrong key gives null', () => {
    const cipher = encryptSecret('geheim', generateKey());
    expect(decryptSecret(cipher, generateKey())).toBeNull();
  });

  test('reads links created by the former Vite app (same CryptoJS format)', () => {
    const key = generateKey();
    const legacy = CryptoJS.AES.encrypt('alter Link', key).toString();
    expect(decryptSecret(legacy, key)).toBe('alter Link');
  });
});

describe('rateLimit', () => {
  test('client IP from X-Forwarded-For without Azure port suffix', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.2.3.4:5678, 10.0.0.1' }))).toBe('1.2.3.4');
    expect(clientIp(new Headers({ 'x-forwarded-for': '2001:db8::1' }))).toBe('2001:db8::1');
    expect(clientIp(new Headers())).toBe('unknown');
  });

  test('window resets after its duration', () => {
    const hit = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(hit('a', 0).allowed).toBe(true);
    expect(hit('a', 10).allowed).toBe(true);
    expect(hit('a', 20).allowed).toBe(false);
    expect(hit('a', 1000).allowed).toBe(true);
  });
});

describe('cors', () => {
  test('only listed origins are allowed', () => {
    const list = 'https://secret.uberli.ch, https://gentle-dune-0f14e8003.azurestaticapps.net';
    expect(isAllowedOrigin('https://secret.uberli.ch', list)).toBe(true);
    expect(isAllowedOrigin('https://evil.example', list)).toBe(false);
    expect(isAllowedOrigin('https://secret.uberli.ch', undefined)).toBe(false);
  });
});
