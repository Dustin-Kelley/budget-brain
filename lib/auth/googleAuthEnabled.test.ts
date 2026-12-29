import assert from 'node:assert/strict';
import test from 'node:test';

import { isGoogleAuthEnabled } from './googleAuthEnabled';

test('google auth flag is opt-in', () => {
  const prev = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
  process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED = 'false';
  assert.equal(isGoogleAuthEnabled(), false);
  process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED = 'true';
  assert.equal(isGoogleAuthEnabled(), true);
  if (prev === undefined) {
    delete process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED;
  } else {
    process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED = prev;
  }
});
