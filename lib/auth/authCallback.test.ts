import assert from 'node:assert/strict';
import test from 'node:test';

import {
  authCallbackFailureFromSearchParams,
  authCallbackFailureMessage,
  googleOAuthRedirectTo,
  loginPathWithAuthError,
  parseLoginAuthErrorParam,
  resolvePostAuthRedirectPath,
} from './authCallback';

test('auth callback failure mapping', () => {
  assert.equal(
    authCallbackFailureFromSearchParams(new URLSearchParams('error=access_denied')),
    'cancelled',
  );
  assert.equal(
    authCallbackFailureFromSearchParams(new URLSearchParams('error=server_error')),
    'provider_error',
  );
  assert.equal(
    authCallbackFailureFromSearchParams(new URLSearchParams()),
    'missing_code',
  );
  assert.equal(
    authCallbackFailureFromSearchParams(new URLSearchParams('code=abc'), { hasCode: true }),
    null,
  );
});

test('login auth_error param only allows known codes', () => {
  assert.equal(parseLoginAuthErrorParam('cancelled'), 'cancelled');
  assert.equal(parseLoginAuthErrorParam('https://evil.example'), null);
  assert.equal(parseLoginAuthErrorParam('exchange_failed'), 'exchange_failed');
});

test('login redirect with auth_error preserves safe oauth next', () => {
  assert.equal(
    loginPathWithAuthError('cancelled', '/oauth/consent?client_id=x'),
    '/login?auth_error=cancelled&next=%2Foauth%2Fconsent%3Fclient_id%3Dx',
  );
  assert.equal(
    loginPathWithAuthError('cancelled', 'https://evil.example'),
    '/login?auth_error=cancelled',
  );
});

test('post-auth redirect uses oauth-safe paths only', () => {
  assert.equal(
    resolvePostAuthRedirectPath('/oauth/consent?x=1', null),
    '/oauth/consent?x=1',
  );
  assert.equal(resolvePostAuthRedirectPath('/settings', null), '/');
  assert.equal(
    resolvePostAuthRedirectPath(null, '/oauth/consent?y=2'),
    '/oauth/consent?y=2',
  );
});

test('google OAuth redirect URI targets app callback', () => {
  assert.equal(
    googleOAuthRedirectTo('https://www.budgetbrain.io'),
    'https://www.budgetbrain.io/auth/callback',
  );
  assert.equal(
    googleOAuthRedirectTo('http://localhost:3000/'),
    'http://localhost:3000/auth/callback',
  );
});

test('auth error messages are user-facing strings', () => {
  assert.match(authCallbackFailureMessage('cancelled'), /cancelled/i);
  assert.match(authCallbackFailureMessage('exchange_failed'), /try again/i);
});
