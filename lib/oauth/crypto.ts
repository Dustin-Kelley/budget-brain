import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function sha256Hex(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function randomToken(prefix: string) {
  return `${prefix}${randomBytes(32).toString('base64url')}`;
}

export function randomClientId() {
  return randomBytes(16).toString('hex');
}

export function pkceChallengeS256(codeVerifier: string) {
  return createHash('sha256').update(codeVerifier).digest('base64url');
}

export function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}