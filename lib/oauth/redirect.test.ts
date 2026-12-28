import assert from 'node:assert/strict';
import test from 'node:test';
import { isAllowedRedirectUri, safeOAuthReturnPath } from './redirect';

test('allows https and localhost redirect URIs', () => {
  assert.equal(isAllowedRedirectUri('https://claude.ai/api/mcp/auth_callback'), true);
  assert.equal(isAllowedRedirectUri('http://localhost:6274/callback'), true);
  assert.equal(isAllowedRedirectUri('http://evil.example/callback'), false);
  assert.equal(isAllowedRedirectUri('javascript:alert(1)'), false);
  assert.equal(isAllowedRedirectUri('cursor://anysphere.cursor-mcp/oauth/callback'), true);
  assert.equal(isAllowedRedirectUri('https://claude.ai/cb#frag'), false);
});

test('oauth return path stays on /oauth/', () => {
  assert.equal(safeOAuthReturnPath('/oauth/consent?client_id=abc'), '/oauth/consent?client_id=abc');
  assert.equal(safeOAuthReturnPath('/settings'), null);
  assert.equal(safeOAuthReturnPath('https://evil.example'), null);
});