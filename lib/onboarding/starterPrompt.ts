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

Paste this into Claude project instructions as the bearer token for REST calls. Then ask me to log a small test expense in ${input.monthParam}.`;
  }
  if (input.client === 'chatgpt') {
    return `${header}

Add a custom GPT action with this bearer token, or paste these rules into the GPT instructions. Then ask me to log a small test expense in ${input.monthParam}.`;
  }
  return `${header}

Paste this into Grok or Cursor agent rules as the bearer token for REST calls. Then ask me to log a small test expense in ${input.monthParam}.`;
}