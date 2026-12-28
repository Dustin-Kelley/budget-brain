import { SCOPE_DETAILS } from './scopes';

export const API_BASE_PATH = '/api/v1';

export type DocHttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export type ApiDocEndpoint = {
  id: string;
  group: string;
  method: DocHttpMethod;
  path: string;
  /** When set, shown in the path badge instead of {API_BASE_PATH}{path}. */
  pathDisplay?: string;
  scope: string | null;
  auth: boolean;
  idempotent: boolean;
  summary: string;
  params?: string;
  body?: string;
  exampleRequest: string;
  exampleResponse: string;
};

export const API_CONVENTIONS = {
  month: 'Path and query months use `January-2026` (full English month name, hyphen, four-digit year).',
  money: 'Amounts are decimal strings with two places, such as `"42.50"`.',
  timezone: 'Calendar month phase uses `America/Chicago`.',
  bodyLimit:
    'JSON request bodies must be at most 65,536 characters (UTF-16 code units, per the API parser).',
  bearer:
    'Send `Authorization: Bearer bb_live_...` (or `bb_test_...` in test environments). Keys are created in the app, not via OAuth.',
  successType: 'Successful responses use `application/json`.',
  errorType: 'Error responses use `application/problem+json` (RFC 7807-style).',
  headers: '`x-request-id` on every response; `cache-control: no-store`.',
  noRateLimit: 'There is no application-level rate limiting in this API version.',
} as const;

export const PROBLEM_STATUSES = [
  { status: 400, slug: 'bad-request', when: 'Malformed JSON, missing query params, body too large.' },
  { status: 400, slug: 'idempotency-key', when: 'Create without `Idempotency-Key` or with a non-UUID v4 value.' },
  { status: 401, slug: 'unauthorized', when: 'Missing, invalid, or revoked API key.' },
  { status: 403, slug: 'forbidden', when: 'Key lacks scope, wrong household, or cannot grant requested scopes.' },
  { status: 404, slug: 'not-found', when: 'Unknown route or record.' },
  { status: 409, slug: 'idempotency-conflict', when: 'Idempotency key reused with a different body or in progress.' },
  { status: 409, slug: 'conflict', when: 'e.g. copy-previous when the month already has groups.' },
  { status: 422, slug: 'validation-error', when: 'Field validation failed; see `errors` array.' },
  { status: 500, slug: 'internal-error', when: 'Unexpected server error.' },
  { status: 503, slug: 'unavailable', when: 'Database unreachable or agent API migration not applied.' },
] as const;

const curlBase = 'https://www.budgetbrain.io';
const key = 'bb_live_YOUR_KEY';
const month = 'January-2026';

function authCurl(path: string, method = 'GET', body?: string, extraHeaders?: string) {
  const lines = [
    `curl -s -X ${method} \\`,
    `  -H "Authorization: Bearer ${key}" \\`,
  ];
  if (extraHeaders) lines.push(`  ${extraHeaders} \\`);
  if (body) {
    lines.push(`  -H "Content-Type: application/json" \\`);
    lines.push(`  -d '${body}' \\`);
  }
  lines.push(`  "${curlBase}${API_BASE_PATH}${path}"`);
  return lines.join('\n');
}

export const API_DOC_GROUPS = [
  'Discovery',
  'Profile',
  'Budget context',
  'Income',
  'Groups and items',
  'Transactions',
  'Month utilities',
  'Debts',
  'API keys',
] as const;

export const API_DOC_ENDPOINTS: ApiDocEndpoint[] = [
  {
    id: 'health',
    group: 'Discovery',
    method: 'GET',
    path: '/health',
    scope: null,
    auth: false,
    idempotent: false,
    summary: 'Liveness check. No authentication.',
    exampleRequest: `curl -s "${curlBase}${API_BASE_PATH}/health"`,
    exampleResponse: '{"status":"ok"}',
  },
  {
    id: 'openapi',
    group: 'Discovery',
    method: 'GET',
    path: '/openapi.json',
    scope: null,
    auth: false,
    idempotent: false,
    summary: 'OpenAPI 3.1 index of paths and scopes. No authentication.',
    exampleRequest: `curl -s "${curlBase}${API_BASE_PATH}/openapi.json"`,
    exampleResponse: '{ "openapi": "3.1.0", "paths": { ... } }',
  },
  {
    id: 'llms-txt',
    group: 'Discovery',
    method: 'GET',
    path: '/llms.txt',
    pathDisplay: '/llms.txt',
    scope: null,
    auth: false,
    idempotent: false,
    summary:
      'Short plain-text guide for AI agents at the site root. The same file is also served at GET /api/v1/llms.txt.',
    exampleRequest: `curl -s "${curlBase}/llms.txt"`,
    exampleResponse: `# Budget Brain

Budget Brain is a zero-based envelope budget...
`,
  },
  {
    id: 'me',
    group: 'Profile',
    method: 'GET',
    path: '/me',
    scope: 'profile:read',
    auth: true,
    idempotent: false,
    summary: 'Signed-in user, household, and feature flags for this key.',
    exampleRequest: authCurl('/me'),
    exampleResponse:
      '{ "household_id": "…", "user": { "id", "email", "first_name", "last_name", "avatar_url" }, "household": { "id", "name" }, "capabilities": { "debts", "category_colors", … } }',
  },
  {
    id: 'me-household',
    group: 'Profile',
    method: 'GET',
    path: '/me/household',
    scope: 'profile:read',
    auth: true,
    idempotent: false,
    summary: 'Household name and member list.',
    exampleRequest: authCurl('/me/household'),
    exampleResponse:
      '{ "household_id": "…", "name": "Your Household", "members": [ { "id", "email", "first_name", … } ] }',
  },
  {
    id: 'household-sync',
    group: 'Budget context',
    method: 'GET',
    path: '/household/sync',
    scope: 'budget:read',
    auth: true,
    idempotent: false,
    summary: 'Monotonic version for cross-device refresh (pairs with Realtime in the app).',
    exampleRequest: authCurl('/household/sync'),
    exampleResponse: '{ "household_id": "…", "version": 3, "updated_at": "2026-01-15T12:00:00.000Z" }',
  },
  {
    id: 'context-budget-month',
    group: 'Budget context',
    method: 'GET',
    path: '/context/budget-month',
    scope: 'budget:read',
    auth: true,
    idempotent: false,
    summary: 'Full month snapshot: income, groups, items, totals, and phase.',
    params: 'Required query: `month=January-2026`. Optional: `include=transactions` to embed transactions.',
    exampleRequest: authCurl(`/context/budget-month?month=${month}`),
    exampleResponse:
      '{ "household_id", "month": { "param", "label", "phase", … }, "income": […], "groups": […], "totals": { … } }',
  },
  {
    id: 'context-home',
    group: 'Budget context',
    method: 'GET',
    path: '/context/home',
    scope: 'budget:read',
    auth: true,
    idempotent: false,
    summary: 'Home dashboard snapshot for a month, including spending projection when available.',
    params: 'Required query: `month=January-2026`.',
    exampleRequest: authCurl(`/context/home?month=${month}`),
    exampleResponse:
      '{ "household_id", "month", "totals", "slices": […], "projection": { … } | null }',
  },
  {
    id: 'context-debts',
    group: 'Debts',
    method: 'GET',
    path: '/context/debts',
    scope: 'debts:read',
    auth: true,
    idempotent: false,
    summary: 'Debt summaries for the household.',
    exampleRequest: authCurl('/context/debts'),
    exampleResponse: '{ "household_id", "data": [ { "id", "name", "balance", … } ] }',
  },
  {
    id: 'context-debt-detail',
    group: 'Debts',
    method: 'GET',
    path: '/context/debts/{id}',
    scope: 'debts:read',
    auth: true,
    idempotent: false,
    summary: 'Single debt with schedule and linked budget items.',
    params: 'Path `{id}`: debt UUID.',
    exampleRequest: authCurl('/context/debts/DEBT_UUID'),
    exampleResponse: '{ "household_id", "debt": { … }, "schedule": […], "linked_items": […] }',
  },
  {
    id: 'list-income',
    group: 'Income',
    method: 'GET',
    path: '/budget-months/{month}/income',
    scope: 'budget:read',
    auth: true,
    idempotent: false,
    summary: 'Income lines for a month.',
    exampleRequest: authCurl(`/budget-months/${month}/income`),
    exampleResponse: `{ "household_id", "month": "${month}", "data": [ { "id", "name", "amount" } ] }`,
  },
  {
    id: 'create-income',
    group: 'Income',
    method: 'POST',
    path: '/budget-months/{month}/income',
    scope: 'budget:write',
    auth: true,
    idempotent: true,
    summary: 'Add an income line.',
    body: '`name` (string), `amount` (money string, zero allowed).',
    exampleRequest: authCurl(
      `/budget-months/${month}/income`,
      'POST',
      '{"name":"Paycheck","amount":"2500.00"}',
      '-H "Idempotency-Key: 11111111-1111-4111-8111-111111111111" \\',
    ),
    exampleResponse: `{ "id", "household_id", "month": "${month}", "name", "amount" }`,
  },
  {
    id: 'update-income',
    group: 'Income',
    method: 'PATCH',
    path: '/income/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Rename or change amount.',
    body: 'Optional: `name`, `amount`.',
    exampleRequest: authCurl('/income/INCOME_UUID', 'PATCH', '{"amount":"2600.00"}'),
    exampleResponse: '{ "id", "household_id", "month", "name", "amount" }',
  },
  {
    id: 'delete-income',
    group: 'Income',
    method: 'DELETE',
    path: '/income/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Remove an income line.',
    exampleRequest: authCurl('/income/INCOME_UUID', 'DELETE'),
    exampleResponse: '{ "household_id", "id", "deleted": true }',
  },
  {
    id: 'list-categories',
    group: 'Groups and items',
    method: 'GET',
    path: '/budget-months/{month}/categories',
    scope: 'budget:read',
    auth: true,
    idempotent: false,
    summary: 'Budget groups (categories) with nested line items.',
    exampleRequest: authCurl(`/budget-months/${month}/categories`),
    exampleResponse: `{ "household_id", "month": "${month}", "data": [ { "id", "name", "color_key", "items": […] } ] }`,
  },
  {
    id: 'create-category',
    group: 'Groups and items',
    method: 'POST',
    path: '/budget-months/{month}/categories',
    scope: 'budget:write',
    auth: true,
    idempotent: true,
    summary: 'Create a group; color is assigned automatically.',
    body: '`name` (string).',
    exampleRequest: authCurl(
      `/budget-months/${month}/categories`,
      'POST',
      '{"name":"Groceries"}',
      '-H "Idempotency-Key: 22222222-2222-4222-8222-222222222222" \\',
    ),
    exampleResponse: '{ "id", "household_id", "name", "color_key", "sort_order", "month" }',
  },
  {
    id: 'update-category',
    group: 'Groups and items',
    method: 'PATCH',
    path: '/categories/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Rename group or change palette color.',
    body: 'Optional: `name`, `color_key`.',
    exampleRequest: authCurl('/categories/CATEGORY_UUID', 'PATCH', '{"name":"Food"}'),
    exampleResponse: '{ "id", "household_id", "name", "color_key", … }',
  },
  {
    id: 'delete-category',
    group: 'Groups and items',
    method: 'DELETE',
    path: '/categories/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Delete a group (and its items).',
    exampleRequest: authCurl('/categories/CATEGORY_UUID', 'DELETE'),
    exampleResponse: '{ "household_id", "id", "deleted": true }',
  },
  {
    id: 'reorder-category',
    group: 'Groups and items',
    method: 'POST',
    path: '/categories/{id}/reorder',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Swap sort order with a neighboring group in the same month.',
    body: '`neighbor_id` (UUID of the other group).',
    exampleRequest: authCurl(
      '/categories/CATEGORY_UUID/reorder',
      'POST',
      '{"neighbor_id":"OTHER_CATEGORY_UUID"}',
    ),
    exampleResponse: '{ "household_id", "id", "moved": true }',
  },
  {
    id: 'create-line-item',
    group: 'Groups and items',
    method: 'POST',
    path: '/categories/{categoryId}/items',
    scope: 'budget:write',
    auth: true,
    idempotent: true,
    summary: 'Add a line item under a group.',
    body: '`name` (string). Optional: `due_day` (1–31).',
    exampleRequest: authCurl(
      '/categories/CATEGORY_UUID/items',
      'POST',
      '{"name":"Rent"}',
      '-H "Idempotency-Key: 33333333-3333-4333-8333-333333333333" \\',
    ),
    exampleResponse: '{ "id", "household_id", "name", "planned", "due_day", … }',
  },
  {
    id: 'update-line-item',
    group: 'Groups and items',
    method: 'PATCH',
    path: '/line-items/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Update planned amount, name, due day, or linked debt.',
    body: 'Optional: `name`, `planned`, `due_day`, `debt_id` (UUID or null).',
    exampleRequest: authCurl('/line-items/ITEM_UUID', 'PATCH', '{"planned":"1200.00"}'),
    exampleResponse: '{ "id", "household_id", "name", "planned", … }',
  },
  {
    id: 'delete-line-item',
    group: 'Groups and items',
    method: 'DELETE',
    path: '/line-items/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Remove a line item.',
    exampleRequest: authCurl('/line-items/ITEM_UUID', 'DELETE'),
    exampleResponse: '{ "household_id", "id", "deleted": true }',
  },
  {
    id: 'list-transactions',
    group: 'Transactions',
    method: 'GET',
    path: '/budget-months/{month}/transactions',
    scope: 'budget:read',
    auth: true,
    idempotent: false,
    summary: 'List budget transactions with filtering and cursor pagination.',
    params:
      'Optional query: `limit` (1–200, default 50), `sort` (`newest`|`oldest`|`amount`), `kind` (`all`|`income`|`expense`), `track=open` (unassigned only), `group_id`, `item_id`, `q` (search, max 80 chars), `cursor`.',
    exampleRequest: authCurl(`/budget-months/${month}/transactions?limit=20&kind=expense`),
    exampleResponse:
      '{ "household_id", "month", "data": […], "pagination": { "has_more", "next_cursor" } }',
  },
  {
    id: 'create-transaction',
    group: 'Transactions',
    method: 'POST',
    path: '/budget-months/{month}/transactions',
    scope: 'budget:write',
    auth: true,
    idempotent: true,
    summary: 'Add a budget transaction. `created_by` is null for API-created rows.',
    body:
      'Required: `amount`, `date` (ISO `YYYY-MM-DD`). Optional: `kind` (`expense`|`income`, default expense), `description`, `line_item_id`, `external_id` (max 200 chars; duplicate returns existing row with 200).',
    exampleRequest: authCurl(
      `/budget-months/${month}/transactions`,
      'POST',
      '{"amount":"12.50","description":"Coffee","date":"2026-01-15","kind":"expense","external_id":"bank-txn-100"}',
      '-H "Idempotency-Key: 44444444-4444-4444-8444-444444444444" \\',
    ),
    exampleResponse: '{ "id", "household_id", "month", "amount", "kind", "external_id", "created_by": null, … }',
  },
  {
    id: 'update-transaction',
    group: 'Transactions',
    method: 'PATCH',
    path: '/budget-transactions/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Update or move a transaction to another month or item.',
    body:
      'Optional: `amount`, `kind`, `date`, `description`, `line_item_id`, `month`, `external_id`.',
    exampleRequest: authCurl(
      '/budget-transactions/TXN_UUID',
      'PATCH',
      '{"description":"Latte"}',
    ),
    exampleResponse: '{ "id", "household_id", "month", … }',
  },
  {
    id: 'delete-transaction',
    group: 'Transactions',
    method: 'DELETE',
    path: '/budget-transactions/{id}',
    scope: 'budget:write',
    auth: true,
    idempotent: false,
    summary: 'Delete a budget transaction.',
    exampleRequest: authCurl('/budget-transactions/TXN_UUID', 'DELETE'),
    exampleResponse: '{ "household_id", "id", "deleted": true }',
  },
  {
    id: 'copy-previous',
    group: 'Month utilities',
    method: 'POST',
    path: '/budget-months/{month}/copy-previous',
    scope: 'budget:write',
    auth: true,
    idempotent: true,
    summary: 'Copy the most recent earlier month into an empty target month.',
    body: 'Empty JSON object `{}`.',
    exampleRequest: authCurl(
      `/budget-months/${month}/copy-previous`,
      'POST',
      '{}',
      '-H "Idempotency-Key: 55555555-5555-4555-8555-555555555555" \\',
    ),
    exampleResponse:
      '{ "household_id", "month", "copied": true, "groups": 5 }',
  },
  {
    id: 'ensure-defaults',
    group: 'Month utilities',
    method: 'POST',
    path: '/budget-months/{month}/ensure-defaults',
    scope: 'budget:write',
    auth: true,
    idempotent: true,
    summary: 'Seed starter groups when the household has no categories anywhere.',
    body: 'Empty JSON object `{}`.',
    exampleRequest: authCurl(
      `/budget-months/${month}/ensure-defaults`,
      'POST',
      '{}',
      '-H "Idempotency-Key: 66666666-6666-4666-8666-666666666666" \\',
    ),
    exampleResponse: `{ "household_id", "month": "${month}", "seeded": true | false }`,
  },
  {
    id: 'list-debts',
    group: 'Debts',
    method: 'GET',
    path: '/debts',
    scope: 'debts:read',
    auth: true,
    idempotent: false,
    summary: 'List all debts.',
    exampleRequest: authCurl('/debts'),
    exampleResponse: '{ "household_id", "data": [ { "id", "name", "balance", … } ] }',
  },
  {
    id: 'get-debt',
    group: 'Debts',
    method: 'GET',
    path: '/debts/{id}',
    scope: 'debts:read',
    auth: true,
    idempotent: false,
    summary: 'Debt detail (same shape as context debt detail).',
    exampleRequest: authCurl('/debts/DEBT_UUID'),
    exampleResponse: '{ "household_id", "debt": { … }, "schedule": […] }',
  },
  {
    id: 'create-debt',
    group: 'Debts',
    method: 'POST',
    path: '/debts',
    scope: 'debts:write',
    auth: true,
    idempotent: true,
    summary: 'Create a debt.',
    body:
      'Fields: `name`, `kind`, `original_balance`, `balance`, `balance_as_of` (ISO date), `apr`, `required_payment`, and optional `lender`, `term_months`, `planned_payment`, `due_day`, `start_date`, `final_payment_date`, `notes`, `archived` — same rules as the debts UI.',
    exampleRequest: authCurl(
      '/debts',
      'POST',
      '{"name":"Car loan","kind":"auto","original_balance":"15000.00","balance":"12000.00","balance_as_of":"2026-01-01","apr":"5.5","required_payment":"350.00"}',
      '-H "Idempotency-Key: 77777777-7777-4777-8777-777777777777" \\',
    ),
    exampleResponse: '{ "household_id", "debt": { … }, … }',
  },
  {
    id: 'update-debt',
    group: 'Debts',
    method: 'PATCH',
    path: '/debts/{id}',
    scope: 'debts:write',
    auth: true,
    idempotent: false,
    summary: 'Update debt fields.',
    body: 'Any subset of the create fields.',
    exampleRequest: authCurl('/debts/DEBT_UUID', 'PATCH', '{"balance":"11500.00"}'),
    exampleResponse: '{ "household_id", "debt": { … } }',
  },
  {
    id: 'delete-debt',
    group: 'Debts',
    method: 'DELETE',
    path: '/debts/{id}',
    scope: 'debts:write',
    auth: true,
    idempotent: false,
    summary: 'Delete a debt.',
    exampleRequest: authCurl('/debts/DEBT_UUID', 'DELETE'),
    exampleResponse: '{ "household_id", "id", "deleted": true }',
  },
  {
    id: 'list-api-keys',
    group: 'API keys',
    method: 'GET',
    path: '/api-keys',
    scope: 'profile:read',
    auth: true,
    idempotent: false,
    summary: 'List your API keys (prefix and scopes only, never the secret).',
    exampleRequest: authCurl('/api-keys'),
    exampleResponse:
      '{ "household_id", "data": [ { "id", "label", "prefix", "scopes", "created_at", "revoked_at" } ] }',
  },
  {
    id: 'create-api-key',
    group: 'API keys',
    method: 'POST',
    path: '/api-keys',
    scope: 'profile:write',
    auth: true,
    idempotent: true,
    summary:
      'Mint a new key. The full `token` is returned once. A key cannot grant scopes it does not already have.',
    body: '`label` (string, max 80), `scopes` (array of scope ids).',
    exampleRequest: authCurl(
      '/api-keys',
      'POST',
      '{"label":"Advisor","scopes":["budget:read","budget:write"]}',
      '-H "Idempotency-Key: 88888888-8888-4888-8888-888888888888" \\',
    ),
    exampleResponse:
      '{ "id", "label", "prefix", "scopes", "token": "bb_live_…", … }',
  },
  {
    id: 'revoke-api-key',
    group: 'API keys',
    method: 'DELETE',
    path: '/api-keys/{id}',
    scope: 'profile:write',
    auth: true,
    idempotent: false,
    summary: 'Revoke a key. Revoked keys receive `401`.',
    exampleRequest: authCurl('/api-keys/KEY_UUID', 'DELETE'),
    exampleResponse: '{ "household_id", "id", "revoked": true }',
  },
];

export { SCOPE_DETAILS };

export function endpointsByGroup() {
  const map = new Map<string, ApiDocEndpoint[]>();
  for (const endpoint of API_DOC_ENDPOINTS) {
    const list = map.get(endpoint.group) ?? [];
    list.push(endpoint);
    map.set(endpoint.group, list);
  }
  return API_DOC_GROUPS.filter((g) => map.has(g)).map((group) => ({
    group,
    endpoints: map.get(group) ?? [],
  }));
}