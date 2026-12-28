import assert from 'node:assert/strict';
import test from 'node:test';
import { pkceChallengeS256, sha256Hex } from './crypto';

test('pkce S256 challenge is stable', () => {
  const verifier = 'dBjftJeZ4CVP-mB92KpruA';
  const challenge = pkceChallengeS256(verifier);
  assert.equal(challenge.length > 10, true);
  assert.equal(pkceChallengeS256(verifier), challenge);
});

test('sha256Hex hashes tokens', () => {
  assert.equal(sha256Hex('abc').length, 64);
});