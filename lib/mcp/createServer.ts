import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ApiCaller } from '@/lib/api/authenticate';
import { registerBudgetBrainTools } from './registerTools';

const OPERATING_GUIDE = `Budget Brain is a household zero-based envelope budget.
Months use January-2026 format. Money is JSON strings with two decimals.
Read get_budget_overview before writes. Ask before destructive edits and past-month changes.
Summarize what you changed and remaining left-to-budget.`;

export function createBudgetBrainMcpServer(getCaller: () => ApiCaller | null) {
  const server = new McpServer(
    {
      name: 'budget-brain',
      version: '1.0.0',
    },
    {
      instructions: OPERATING_GUIDE,
    },
  );

  registerBudgetBrainTools(server, getCaller);

  server.registerResource(
    'operating-guide',
    'budgetbrain://docs/operating-guide',
    {
      title: 'Agent operating guide',
      description: 'House rules for budgeting with Budget Brain',
      mimeType: 'text/markdown',
    },
    async () => ({
      contents: [
        {
          uri: 'budgetbrain://docs/operating-guide',
          mimeType: 'text/markdown',
          text: OPERATING_GUIDE,
        },
      ],
    }),
  );

  server.registerPrompt(
    'monthly-check-in',
    {
      title: 'Monthly check-in',
      description: 'Starter flow for pacing and adjustments',
    },
    async () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: 'Run get_home_summary for the current budget month, then get_budget_overview. Explain pacing and flag groups over plan. Only suggest budget moves — ask before changing planned amounts.',
          },
        },
      ],
    }),
  );

  return server;
}