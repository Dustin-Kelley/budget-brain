import { publicCopyOrigin } from '@/lib/app/publicOrigin';

export function buildAgentStarterPrompt(input: {
  apiToken: string;
  monthParam: string;
  client: 'chatgpt' | 'claude' | 'grok';
}) {
  const origin = publicCopyOrigin();
  const base = `${origin}/api/v1`;
  const header = `You are connected to Budget Brain (${base}).
Before any write, read GET ${base}/context/budget-month?month=${input.monthParam}.
Months use English labels like ${input.monthParam}. Money is a string with two decimals ("42.50").
Every POST create needs header Idempotency-Key: a new UUID v4.
Authorization: Bearer ${input.apiToken}
House rules: ${origin}/llms.txt
After you change something, summarize what you updated for the user.`;

  if (input.client === 'claude') {
    return `${header}

Paste this bearer token into Claude project instructions, or use it if Claude asks during MCP setup. Then ask me to log a small test expense in ${input.monthParam}.`;
  }
  if (input.client === 'chatgpt') {
    return `${header}

Add a custom GPT action with this bearer token, or paste these rules into the GPT instructions. Then ask me to log a small test expense in ${input.monthParam}.`;
  }
  return `${header}

Use this bearer token for Budget Brain API calls in Grok or Cursor. Then ask me to log a small test expense in ${input.monthParam}.`;
}