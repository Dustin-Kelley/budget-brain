/**
 * Plain-text agent index served at /llms.txt and GET /api/v1/llms.txt.
 * Keep accurate to the API v1 in lib/api/.
 */

export const LLMS_TXT = `# Budget Brain

Budget Brain is a zero-based envelope budgeting app at https://www.budgetbrain.io. People plan the month, give every dollar a job, and log spending. They can bring ChatGPT, Claude, or Grok with the MCP connector at https://www.budgetbrain.io/api/mcp and OAuth sign-in. An API key is the fallback when an agent cannot use MCP. Budget Brain does not run models on household data. It does not connect to a bank.

Public pages: https://www.budgetbrain.io/welcome · FAQ https://www.budgetbrain.io/faq · Agents https://www.budgetbrain.io/agents · Compare https://www.budgetbrain.io/compare · Full notes https://www.budgetbrain.io/llms-full.txt

Budget Brain is designed around your own agent from day one. The primary connection is MCP with OAuth. An API key works with any agent that can call the API. YNAB has an MCP server. Monarch has an MCP connector. See https://www.budgetbrain.io/compare for the current comparison.

# Agent guide

Your human signs in on the web. Prefer MCP at https://www.budgetbrain.io/api/mcp with OAuth. If you cannot use MCP, read and update the same numbers through the API with their personal API key.

Production base URL: https://www.budgetbrain.io/api/v1
This file: https://www.budgetbrain.io/llms.txt
Human connect guide: https://www.budgetbrain.io/docs
OpenAPI: GET /api/v1/openapi.json

## What an agent is here

An agent is an AI assistant (ChatGPT, Claude, Grok, or similar) that can call web APIs on the user's behalf. Budget Brain does not run models on household data; the user brings their own subscription. Prefer MCP with OAuth. An API key is the fallback.

## House rules (always)

1. Read before you write. Start with GET /api/v1/context/budget-month?month=January-2026 (scope budget:read). Use GET /api/v1/me when profile:read is on the key.
2. Use the correct month. Budget months look like January-2026 (English month name, hyphen, four-digit year). Put the month in paths and ?month= query params. Always pass an explicit month; do not rely on implicit server dates.
3. Prefer editing existing line items over creating duplicates. Match by name and group when logging routine spend.
4. Keep zero-based intent. When planning, allocate planned amounts so income minus total planned approaches zero; tell the user how much is still left to budget.
5. Ask before destructive actions. Confirm before DELETE on income, groups, items, transactions, or debts. Confirm before bulk changes to past months.
6. Ask before changing prior months unless the user is reconciling that month on purpose.
7. Never create duplicate transactions for the same real-world spend. Use external_id on creates or search the month's list before POST.
8. Use a fresh Idempotency-Key (UUID v4) for each new POST create. Reuse a key only when retrying the exact same JSON body.
9. Recommend least-privilege keys: budget:read for coaching only; add budget:write when the user wants you to log or re-plan.
10. Summarize after writes: names, amounts, month, and remaining left-to-budget.
11. Do not invent routes. If it is not in OpenAPI or this file, it does not exist.
12. Quote request_id from error responses if the user needs support.

## Auth

- REST and MCP: Authorization: Bearer bb_live_... or OAuth access token bb_oauth_... from the Budget Brain authorization server (user consent in the app).
- MCP without a token: 401 with WWW-Authenticate pointing at protected-resource metadata.
- API keys are created in Settings → API keys (or derived automatically for OAuth connectors). The full key secret is shown once for manual keys.
- Each key or OAuth grant has scopes. Missing scope → 403.

Scopes:
- budget:read — read months, income, groups, line items, transactions
- budget:write — create and change budget data
- debts:read / debts:write — debts and schedules
- profile:read — GET /me, household, list keys
- profile:write — create and revoke keys (cannot grant scopes the key does not have)
- budget:danger, household:admin — reserved; reset/rollover/invites not in this API version

## Domain model (short)

- Household: one shared plan per API key. You cannot access another household.
- Budget month: January-2026 format. Each month has its own income rows, groups (categories), and line items.
- Month phase (past | current | future): America/Chicago calendar, not the user's browser timezone.
- Groups and line items: group = category (e.g. Food); line item = envelope (e.g. Groceries) with planned amount string.
- Transactions: filed under a budget month (transactions.month + year), with calendar date YYYY-MM-DD and kind expense or income. Calendar date may differ from the filed month.
- copy-previous: copies groups, line items, and income from the latest earlier month into an empty target month (409 if target already has groups).
- ensure-defaults: seeds starter groups at $0 planned when the household has never had a plan.
- Debts: balances and schedules; line items may link via debt_id.
- Not in API v1: bank accounts, ledger, reset month, rollover overwrite, invites.
- MCP (recommended): Streamable HTTP at https://www.budgetbrain.io/api/mcp (alias /mcp). OAuth 2.1 with PKCE — metadata at /.well-known/oauth-authorization-server and /api/mcp/.well-known/oauth-protected-resource. Dynamic client registration at POST /api/oauth/register. Fallback: Authorization: Bearer bb_live_... on MCP and REST.
- Activity feed: GET /api/v1/activity lists recent changes. Agent writes set api_key_id and appear as actor type agent.
- Undo: POST /api/v1/activity/{id}/undo (budget:write) reverts an agent change when the record has not changed since. Tell your human what you changed after every write.

## Formats

- Money: JSON strings with two decimal places, e.g. "42.50". Do not send floats.
- Transaction date: YYYY-MM-DD.
- Success: application/json. Errors: application/problem+json (type, title, status, detail, often request_id, errors[]).
- JSON body max: 65536 characters.

## Creates, idempotency, duplicates

- POST creates require header Idempotency-Key: UUID v4.
- Same key + same body → replay saved response. Same key + different body → 409 idempotency-conflict.
- Keys are scoped to the API user, not per API key row.
- Transactions optional external_id (max 200 chars): duplicate in household returns existing row (200).
- API-created transactions have created_by null and api_key_id set on the row when written via a key.

## Recommended read order

GET /api/v1/context/budget-month?month=January-2026

Optional:
GET /api/v1/context/home?month=January-2026
GET /api/v1/context/debts
GET /api/v1/me
GET /api/v1/household/sync

Use include=transactions on budget-month when you need full transaction detail in one trip (see OpenAPI).

## Workflows

### Log transactions from a statement

1. GET context/budget-month?month=… — groups, items, existing transactions.
2. Map line items by normalized name.
3. For each row: check external_id; match line_item_id; POST /budget-months/{month}/transactions with amount, date, kind expense|income, description, line_item_id, external_id; new Idempotency-Key per row.
4. Report totals vs planned; flag unassigned spend.

### Plan next month

1. Confirm target month (Chicago calendar).
2. If empty and prior plan exists: POST /budget-months/{month}/copy-previous once.
3. Else if no history and user wants starter groups: POST ensure-defaults.
4. GET context/budget-month again; PATCH income and line item planned amounts until left-to-budget ≈ 0; summarize.

### Monthly check-in (current month)

1. GET context/home?month=… for projection and phase.
2. Explain phase and surplus vs plan; flag groups over spent vs planned.
3. Suggest plan changes only with user approval; optional statement import workflow.

### Debt payoff

1. GET context/debts or /debts/{id}; cross-check line items with debt_id on the budget month.
2. Use debts:write only when the user asks to change debts.

## Quick endpoint reference

GET /context/budget-month?month=January-2026 — month snapshot
GET /context/home?month=January-2026 — projection
GET /budget-months/{month}/transactions — list
POST /budget-months/{month}/transactions — create
PATCH /budget-transactions/{id} — update
POST /budget-months/{month}/copy-previous — copy plan
POST /budget-months/{month}/ensure-defaults — seed groups
GET /debts, GET /debts/{id} — debts
GET /activity?limit=50 — recent household changes (budget:read)
POST /activity/{id}/undo — revert an agent change (budget:write)

GET /health — no auth
`;