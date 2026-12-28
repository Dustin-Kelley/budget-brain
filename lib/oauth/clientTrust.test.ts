import assert from 'node:assert/strict';
import test from 'node:test';
import {
  agentConnectDisplayName,
  agentConsentHeadingName,
  isKnownAgentRedirect,
  redirectHost,
  resolveAgentTrust,
  trustReturnOrigin,
} from './clientTrust';

test('verified agent hosts resolve to branded trust on https', () => {
  assert.deepEqual(
    resolveAgentTrust('https://claude.ai/api/mcp/auth_callback'),
    { kind: 'verified', displayName: 'Claude', brandKey: 'claude', host: 'claude.ai' },
  );
  assert.deepEqual(resolveAgentTrust('https://www.claude.com/callback').kind, 'verified');
  const chatgpt = resolveAgentTrust('https://chatgpt.com/connector_platform_oauth_redirect');
  assert.equal(chatgpt.kind === 'verified' ? chatgpt.displayName : null, 'ChatGPT');
  assert.deepEqual(resolveAgentTrust('https://chat.openai.com/a/callback').kind, 'verified');
  const cursor = resolveAgentTrust('https://www.cursor.com/agents/mcp/oauth/callback');
  assert.equal(cursor.kind === 'verified' ? cursor.displayName : null, 'Cursor');
  const grok = resolveAgentTrust('https://grok.com/oauth/cb');
  assert.equal(grok.kind === 'verified' ? grok.displayName : null, 'Grok');
  const gemini = resolveAgentTrust('https://vertexaisearch.cloud.google.com/oauth-redirect');
  assert.equal(gemini.kind === 'verified' ? gemini.displayName : null, 'Gemini');
});

test('localhost is local development, not a verified brand', () => {
  assert.deepEqual(resolveAgentTrust('http://localhost:6274/oauth/callback'), {
    kind: 'local',
    displayName: 'Local development',
    host: 'localhost',
  });
  assert.equal(isKnownAgentRedirect('http://localhost:6274/oauth/callback'), false);
});

test('non-https and custom schemes cannot be verified', () => {
  assert.equal(resolveAgentTrust('http://claude.ai/callback').kind, 'unknown');
  assert.equal(resolveAgentTrust('evilapp://claude.ai/cb').kind, 'unknown');
  assert.equal(isKnownAgentRedirect('evilapp://claude.ai/cb'), false);
});

test('a client that only claims a known name on an unknown host stays unverified', () => {
  assert.equal(resolveAgentTrust('https://evil.example/oauth/callback').kind, 'unknown');
  assert.equal(redirectHost('https://evil.example/oauth/callback'), 'evil.example');
  assert.equal(isKnownAgentRedirect('https://evil.example/oauth/callback'), false);
  assert.equal(isKnownAgentRedirect('https://claude.ai.evil.example/cb'), false);
});

test('trust return origin falls back to scheme when host is empty', () => {
  const trust = resolveAgentTrust('myapp:/oauth/callback');
  assert.equal(trust.kind, 'unknown');
  assert.equal(trustReturnOrigin('myapp:/oauth/callback', trust), 'myapp://');
  const cursorTrust = resolveAgentTrust('cursor://auth/callback');
  assert.equal(cursorTrust.kind, 'unknown');
  assert.equal(trustReturnOrigin('cursor://auth/callback', cursorTrust), 'cursor://auth');
  const cursorBare = resolveAgentTrust('cursor:/callback');
  assert.equal(trustReturnOrigin('cursor:/callback', cursorBare), 'cursor://');
});

test('display name prefers registry over self-reported client_name when verified', () => {
  const trust = resolveAgentTrust('https://www.cursor.com/agents/mcp/oauth/callback');
  assert.equal(agentConnectDisplayName(trust, 'Totally Not Cursor'), 'Cursor');
});

test('unverified consent heading qualifies self-reported names', () => {
  const trust = resolveAgentTrust('https://evil.example/cb');
  assert.equal(agentConsentHeadingName(trust, 'Fake Cursor'), '"Fake Cursor" (unverified)');
});