import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { buildAgentStarterPrompt } from './starterPrompt';

function withEnv(
  patch: Record<string, string | undefined>,
  run: () => void,
) {
  const saved: Record<string, string | undefined> = {};
  for (const key of Object.keys(patch)) {
    saved[key] = process.env[key];
    const value = patch[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

describe('buildAgentStarterPrompt', () => {
  it('uses the canonical public host, not NEXT_PUBLIC_APP_URL', () => {
    withEnv(
      {
        NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
        NEXT_PUBLIC_CANONICAL_APP_URL: undefined,
      },
      () => {
        const prompt = buildAgentStarterPrompt({
          apiToken: 'bb_live_test',
          monthParam: 'January-2026',
          client: 'claude',
        });
        assert.match(prompt, /https:\/\/www\.budgetbrain\.io\/api\/v1/);
        assert.doesNotMatch(prompt, /localhost/);
        assert.match(prompt, /https:\/\/www\.budgetbrain\.io\/llms\.txt/);
      },
    );
  });

  it('varies closing copy by agent client', () => {
    withEnv({ NEXT_PUBLIC_CANONICAL_APP_URL: undefined }, () => {
      const claude = buildAgentStarterPrompt({
        apiToken: 'bb_live_test',
        monthParam: 'January-2026',
        client: 'claude',
      });
      const chatgpt = buildAgentStarterPrompt({
        apiToken: 'bb_live_test',
        monthParam: 'January-2026',
        client: 'chatgpt',
      });
      assert.ok(claude.includes('Claude project instructions'));
      assert.doesNotMatch(claude, /MCP/i);
      assert.ok(chatgpt.includes('custom GPT'));
    });
  });
});