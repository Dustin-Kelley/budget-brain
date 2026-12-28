export const LLMS_TXT = `# Budget Brain

Budget Brain is a zero-based envelope budget. The agent HTTP API lives on the same app at /api/v1.

- Auth: personal API key, Authorization: Bearer bb_live_...
- Create the first key in the app: Settings → API keys. The token is shown once.
- Month: January-2026 format (e.g. January-2026). Calendar phase uses America/Chicago.
- Money: decimal strings with two places, such as "42.50".
- Creates require Idempotency-Key: a UUID v4. Reusing it with a different body returns 409.
- Transactions may set external_id. A repeat id returns the existing transaction.
- Transactions created through the API have created_by null.
- Scopes: budget:read, budget:write, debts:read, debts:write, profile:read, profile:write, budget:danger, household:admin.
- Start with GET /api/v1/context/budget-month?month=January-2026
- Human-readable API docs: /docs/api
- OpenAPI: /api/v1/openapi.json
- This file: /llms.txt

Not in this version: accounts, ledger, reset month, rollover overwrite, household invites, avatar upload, audit undo, OAuth.
`;

export function openApiDocument(origin: string) {
  const server = origin ? `${origin}/api/v1` : '/api/v1';
  return {
    openapi: '3.1.0',
    info: {
      title: 'Budget Brain Agent API',
      version: '1.0.0',
      description:
        'Read and update a household envelope budget with a personal API key. Accounts and the ledger are not part of this version.',
    },
    servers: [{ url: server }],
    security: [{ bearer: [] }],
    components: {
      securitySchemes: {
        bearer: { type: 'http', scheme: 'bearer' },
      },
    },
    paths: {
      '/health': { get: { security: [], summary: 'Liveness check' } },
      '/openapi.json': { get: { security: [], summary: 'This document' } },
      '/llms.txt': { get: { security: [], summary: 'Short index for agents' } },
      '/me': { get: { summary: 'Profile and household', 'x-scope': 'profile:read' } },
      '/me/household': { get: { summary: 'Household members', 'x-scope': 'profile:read' } },
      '/household/sync': { get: { summary: 'Change version', 'x-scope': 'budget:read' } },
      '/context/budget-month': {
        get: { summary: 'Month snapshot', 'x-scope': 'budget:read' },
      },
      '/context/home': {
        get: { summary: 'Month snapshot plus projection', 'x-scope': 'budget:read' },
      },
      '/context/debts': { get: { summary: 'Debt summaries', 'x-scope': 'debts:read' } },
      '/context/debts/{id}': { get: { summary: 'Debt detail', 'x-scope': 'debts:read' } },
      '/budget-months/{month}/income': {
        get: { summary: 'List income', 'x-scope': 'budget:read' },
        post: { summary: 'Create income', 'x-scope': 'budget:write' },
      },
      '/income/{id}': {
        patch: { summary: 'Update income', 'x-scope': 'budget:write' },
        delete: { summary: 'Delete income', 'x-scope': 'budget:write' },
      },
      '/budget-months/{month}/categories': {
        get: { summary: 'List groups', 'x-scope': 'budget:read' },
        post: { summary: 'Create a group', 'x-scope': 'budget:write' },
      },
      '/categories/{id}': {
        patch: { summary: 'Rename or recolor a group', 'x-scope': 'budget:write' },
        delete: { summary: 'Delete a group', 'x-scope': 'budget:write' },
      },
      '/categories/{id}/reorder': {
        post: { summary: 'Swap with a neighbor group', 'x-scope': 'budget:write' },
      },
      '/categories/{categoryId}/items': {
        post: { summary: 'Create a line item', 'x-scope': 'budget:write' },
      },
      '/line-items/{id}': {
        patch: { summary: 'Update a line item', 'x-scope': 'budget:write' },
        delete: { summary: 'Delete a line item', 'x-scope': 'budget:write' },
      },
      '/budget-months/{month}/transactions': {
        get: { summary: 'List budget transactions', 'x-scope': 'budget:read' },
        post: { summary: 'Create a budget transaction', 'x-scope': 'budget:write' },
      },
      '/budget-transactions/{id}': {
        patch: { summary: 'Update or move a transaction', 'x-scope': 'budget:write' },
        delete: { summary: 'Delete a transaction', 'x-scope': 'budget:write' },
      },
      '/budget-months/{month}/copy-previous': {
        post: { summary: 'Copy the previous month into an empty month', 'x-scope': 'budget:write' },
      },
      '/budget-months/{month}/ensure-defaults': {
        post: { summary: 'Seed starter groups when the household has none', 'x-scope': 'budget:write' },
      },
      '/debts': {
        get: { summary: 'List debts', 'x-scope': 'debts:read' },
        post: { summary: 'Create a debt', 'x-scope': 'debts:write' },
      },
      '/debts/{id}': {
        get: { summary: 'Debt detail and schedule', 'x-scope': 'debts:read' },
        patch: { summary: 'Update a debt', 'x-scope': 'debts:write' },
        delete: { summary: 'Delete a debt', 'x-scope': 'debts:write' },
      },
      '/api-keys': {
        get: { summary: 'List API keys', 'x-scope': 'profile:read' },
        post: { summary: 'Create an API key', 'x-scope': 'profile:write' },
      },
      '/api-keys/{id}': {
        delete: { summary: 'Revoke an API key', 'x-scope': 'profile:write' },
      },
    },
  };
}
