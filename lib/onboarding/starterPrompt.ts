const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'http://localhost:3000';

export function buildAgentStarterPrompt(input: {
  apiToken: string;
  monthParam: string;
  client: 'chatgpt' | 'claude' | 'grok';
}) {
  const base = `${appUrl}/api/v1`;
  const common = `You are connected to Budget Brain (${base}).
Read GET ${base}/context/budget-month?month=${input.monthParam} before any write.
Months use English names like ${input.monthParam}. Money is a string with two decimals ("42.50").
Every POST create needs header Idempotency-Key: <new UUID v4>.
Authorization: Bearer ${input.apiToken}
House rules: ${appUrl}/llms.txt
After you change something, tell the user exactly what you updated.`;

  if (input.client === 'claude') {
    return `${common}

In Claude, paste this key in your project instructions or custom connector settings, then ask me to log a small test expense.`;
  }
  if (input.client === 'chatgpt') {
    return `${common}

In ChatGPT, add a custom action or paste these rules into a GPT's instructions with the bearer token above.`;
  }
  return `${common}

In Grok or Cursor, use this bearer token for Budget Brain API calls.`;
}

export { appUrl };