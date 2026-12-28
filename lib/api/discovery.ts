export const LLMS_TXT = `# Budget Brain HTTP API

Budget Brain is a zero-based envelope budget app. This API lets you read and update a user's budget, transactions, and debts with a personal API key (same household as the signed-in user who created the key).

## Auth

- Header: Authorization: Bearer bb_live_...
- Create a key in the app: Settings → API keys. Copy the token when shown — it is not shown again.
- Optional test prefix: bb_test_...

## Quick start for agents

1. Human-readable docs: /docs/api
2. This file: /llms.txt (also GET /api/v1/llms.txt)
3. OpenAPI: GET /api/v1/openapi.json
4. First data call: GET /api/v1/context/budget-month?month=January-2026 (scope budget:read)

## Scopes (permissions on the key)

- budget:read — read months, income, groups, line items, transactions
- budget:write — create and change budget data
- debts:read — read debts and schedules
- debts:write — create and change debts
- profile:read — read profile, household, list keys
- profile:write — create and revoke API keys
- budget:danger — stored on key; reset/rollover not in this API version
- household:admin — stored on key; invites not in this API version

## Formats

- Budget month: January-2026 (English month name, hyphen, four-digit year)
- Money: decimal strings with two places, e.g. "42.50"
- Month phase (past/current/future): America/Chicago calendar
- Success: application/json
- Errors: application/problem+json (fields type, title, status, detail, often request_id)
- JSON body max size: 65536 characters (text.length on the server)

## Creates and retries

- POST routes that create a resource require header Idempotency-Key: a UUID v4
- Same key + same JSON body replays the saved response
- Same key + different body returns 409 idempotency-conflict
- POST budget transactions may set external_id (max 200 chars); duplicate external_id in the household returns the existing row (200)
- API-created transactions have created_by null

## Base URL

- Version prefix: /api/v1
- Health (no auth): GET /api/v1/health

## Not in this version

accounts, ledger, reset month, rollover overwrite, household invites, avatar upload, audit undo, OAuth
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