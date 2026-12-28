import assert from 'node:assert/strict';
import test from 'node:test';
import { isKnownAgentRedirect, redirectHost } from './clientTrust';

test('known agent hosts are trusted', () => {
  assert.equal(isKnownAgentRedirect('https://claude.ai/api/mcp/auth_callback'), true);
  assert.equal(isKnownAgentRedirect('https://www.claude.com/callback'), true);
  assert.equal(isKnownAgentRedirect('https://chatgpt.com/connector_platform_oauth_redirect'), true);
  assert.equal(isKnownAgentRedirect('https://chat.openai.com/a/callback'), true);
  assert.equal(isKnownAgentRedirect('http://localhost:6274/oauth/callback'), true);
});

test('a client that only claims the name Claude is unverified', () => {
  assert.equal(isKnownAgentRedirect('https://evil.example/oauth/callback'), false);
  assert.equal(redirectHost('https://evil.example/oauth/callback'), 'evil.example');
  assert.equal(isKnownAgentRedirect('https://claude.ai.evil.example/cb'), false);
});