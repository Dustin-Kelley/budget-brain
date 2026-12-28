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
  month:
    'A budget month looks like `January-2026` — full English month name, a hyphen, then the year. Use that in paths and query strings.',
  money: 'Money is a string with two decimal places, like `"42.50"`.',
  timezone:
    'Whether a month is past, current, or future uses the `America/Chicago` calendar.',
  bodyLimit:
    'JSON bodies can be at most 65,536 characters (what the server counts as `text.length`).',
  bearer:
    'Send your key as `Authorization: Bearer bb_live_...` (or `bb_test_...` in test). Keys are created in the app, not with OAuth.',
  successType: 'Successful responses are JSON (`application/json`).',
  errorType: 'Errors are JSON problem documents (`application/problem+json`).',
  headers:
    'Every response includes `x-request-id` (quote it if you contact support) and `cache-control: no-store`.',
  noRateLimit: 'This API version does not apply a rate limit.',
} as const;

export const PROBLEM_STATUSES = [
  {
    status: 400,
    slug: 'bad-request',
    when:
      'The request is not readable — bad JSON, a missing required query param, or a body that is too large. Fix the request and try again.',
  },
  {
    status: 400,
    slug: 'idempotency-key',
    when:
      'You called a create route without `Idempotency-Key`, or the value is not a UUID v4. Add a fresh UUID v4 header and retry.',
  },
  {
    status: 401,
    slug: 'unauthorized',
    when:
      'No key, a wrong key, or a revoked key. Check `Authorization: Bearer …` or create a new key in Settings.',
  },
  {
    status: 403,
    slug: 'forbidden',
    when:
      'The key is valid but not allowed — missing scope, wrong household, or trying to grant permissions the key does not have. Use a key with the listed scope or fewer scopes.',
  },
  {
    status: 404,
    slug: 'not-found',
    when: 'That URL or record id does not exist. Check the path and id.',
  },
  {
    status: 409,
    slug: 'idempotency-conflict',
    when:
      'You reused an idempotency key with a different body, or a create with that key is still running. Wait, or use a new UUID v4 for a new create.',
  },
  {
    status: 409,
    slug: 'conflict',
    when:
      'The action does not fit the current data — for example, copy-previous when the month already has groups. Change the month or clear it first.',
  },
  {
    status: 422,
    slug: 'validation-error',
    when:
      'A field failed validation. Read `detail` and the `errors` list, fix those fields, and send again.',
  },
  {
    status: 500,
    slug: 'internal-error',
    when: 'A server error. Retry once; if it persists, note the `request_id` from the response.',
  },
  {
    status: 503,
    slug: 'unavailable',
    when:
      'The API database is unreachable or the agent API migration is not applied on this environment. Retry later or check hosting setup.',
  },
] as const;

const curlBase = 'https://www.budgetbrain.io';
const key = 'bb_live_YOUR_KEY';
const month = 'January-2026';

function authCurl(path: string, method = 'GET', body?: string, extraHeaders?: string) {
  const lines = [
    `curl -s -X ${method} \\`,
    `  -H "Authorization: Bearer ${key}" \\`,
  ];
  if (extraHeaders) {
    const headerLine = extraHeaders.trimEnd().replace(/\\+$/, '').trim();
    lines.push(`  ${headerLine} \\`);
  }
  if (body) {
    lines.push(`  -H "Content-Type: application/json" \\`);
    lines.push(`  -d '${body}' \\`);
  }
  lines.push(`  "${curlBase}${API_BASE_PATH}${path}"`);
  return lines.join('\n');
}

/** First-call example for the docs quick start. */
export const QUICK_START_CURL = authCurl(`/context/budget-month?month=${month}`);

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

export const API_GROUP_INTROS: Record<(typeof API_DOC_GROUPS)[number], string> = {
  Discovery: 'Health checks and machine-readable indexes — no API key needed.',
  Profile: 'Who you are and who shares your household.',
  'Budget context': 'Big snapshots of a budget month or home screen — good first reads.',
  Income: 'Paychecks and other income lines for one budget month.',
  'Groups and items':
    'Groups are envelope categories; line items are the rows you plan and spend against inside a group.',
  Transactions: 'Money in and out for a month — expenses and income entries.',
  'Month utilities': 'Set up a new month quickly when it is still empty.',
  Debts: 'Loans and balances, including payoff context.',
  'API keys': 'List, create, or revoke keys when your key has profile permissions.',
};

export const API_DOC_ENDPOINTS: ApiDocEndpoint[] = [
  {
    id: 'health',
    group: 'Discovery',
    method: 'GET',
    path: '/health',
    scope: null,
    auth: false,
    idempotent: false,
    summary: 'Check that the API is up. You do not need a key.',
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
    summary: 'Download a machine-readable list of routes and scopes. No key needed.',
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
      'Short plain-text guide for AI assistants at `/llms.txt`. The same text is available at `GET /api/v1/llms.txt`.',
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
    summary: 'See your profile, your household name, and which optional features this server supports.',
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
    summary: 'List everyone in your household and how the household is named.',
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
    summary:
      'Get a version number that bumps when the budget changes — useful to know when to refetch data.',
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
    summary:
      'Load one budget month in a single call — income, groups, line items, totals, and whether the month is past or current.',
    params:
      'Required query: `month=January-2026`. Optional: `include=transactions` to include transactions in the same response.',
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
    summary:
      'Load what the Home screen shows for a month, including a spending projection when the app can compute one.',
    params: 'Required query: `month=January-2026` (same month format as everywhere else).',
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
    summary: 'List debts with balances — a lighter view than the full detail route.',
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
    summary:
      'Load one debt with its payoff schedule and any budget line items linked to it.',
    params: 'Path `{id}`: the debt’s UUID.',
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
    summary: 'List every income line you planned for this budget month.',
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
    summary: 'Add a new paycheck or other income line to the month.',
    body: 'Send `name` (text) and `amount` (money string; zero is allowed).',
    exampleRequest: authCurl(
      `/budget-months/${month}/income`,
      'POST',
      '{"name":"Paycheck","amount":"2500.00"}',
      '-H "Idempotency-Key: 11111111-1111-4111-8111-111111111111"',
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
    summary: 'Change the name or amount on an existing income line.',
    body: 'Send either or both: `name`, `amount`.',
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
    summary: 'Delete an income line from the month.',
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
    summary: 'List budget groups for the month, each with its line items nested underneath.',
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
    summary: 'Add a new budget group for the month. The app picks a color for you.',
    body: 'Send `name` (text).',
    exampleRequest: authCurl(
      `/budget-months/${month}/categories`,
      'POST',
      '{"name":"Groceries"}',
      '-H "Idempotency-Key: 22222222-2222-4222-8222-222222222222"',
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
    summary: 'Rename a group or change its color in the palette.',
    body: 'Send either or both: `name`, `color_key`.',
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
    summary: 'Delete a group and every line item inside it.',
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
    summary: 'Move a group up or down next to another group in the same month.',
    body: 'Send `neighbor_id` — the UUID of the group you are swapping with.',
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
    summary: 'Add a planned spending row (line item) under a group.',
    body: 'Send `name` (text). Optional: `due_day` from 1 to 31.',
    exampleRequest: authCurl(
      '/categories/CATEGORY_UUID/items',
      'POST',
      '{"name":"Rent"}',
      '-H "Idempotency-Key: 33333333-3333-4333-8333-333333333333"',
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
    summary: 'Change how much you planned, the name, the due day, or which debt is linked.',
    body: 'Send any of: `name`, `planned`, `due_day`, `debt_id` (UUID or `null` to unlink).',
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
    summary:
      'Delete a line item from its group. Transactions keep their amounts but lose this assignment (line_item_id set to null).',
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
    summary: 'List spending and income entries for the month. You can filter, search, and page through results.',
    params:
      'Optional query: `limit` (1–200, default 50), `sort` (`newest`, `oldest`, or `amount`), `kind` (`all`, `income`, or `expense`), `track=open` (only items not assigned to a line item), `group_id`, `item_id`, `q` (search text, max 80 characters), `cursor` (for the next page).',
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
    summary:
      'Record money in or out for the month. Rows you add here have `created_by` set to null (they are not tied to a human user id).',
    body:
      'Required: `amount`, `date` (`YYYY-MM-DD`). Optional: `kind` (`expense` or `income`, default `expense`), `description`, `line_item_id`, `external_id` (max 200 characters; if that id already exists in your household you get the existing row back with status 200).',
    exampleRequest: authCurl(
      `/budget-months/${month}/transactions`,
      'POST',
      '{"amount":"12.50","description":"Coffee","date":"2026-01-15","kind":"expense","external_id":"bank-txn-100"}',
      '-H "Idempotency-Key: 44444444-4444-4444-8444-444444444444"',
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
    summary: 'Change a transaction or move it to another month or line item.',
    body:
      'Send any of: `amount`, `kind`, `date`, `description`, `line_item_id`, `month`, `external_id`.',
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
    summary: 'Remove a transaction from the month.',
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
    summary:
      'Fill an empty month by copying groups, line items, and income from the latest earlier month that has a plan.',
    body: 'Send an empty JSON object `{}`.',
    exampleRequest: authCurl(
      `/budget-months/${month}/copy-previous`,
      'POST',
      '{}',
      '-H "Idempotency-Key: 55555555-5555-4555-8555-555555555555"',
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
    summary:
      'If your household has never had any groups, add the default starter groups for this month.',
    body: 'Send an empty JSON object `{}`.',
    exampleRequest: authCurl(
      `/budget-months/${month}/ensure-defaults`,
      'POST',
      '{}',
      '-H "Idempotency-Key: 66666666-6666-4666-8666-666666666666"',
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
    summary: 'List every debt in your household.',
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
    summary: 'Load full detail for one debt, including its schedule.',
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
    summary: 'Add a new debt with the same fields you can set in the Debts screen.',
    body:
      'Required: `name`, `kind`, `original_balance`, `balance`, `balance_as_of` (date `YYYY-MM-DD`), `apr`, `required_payment`. Optional: `lender`, `term_months`, `planned_payment`, `due_day`, `start_date`, `final_payment_date`, `notes`, `archived`.',
    exampleRequest: authCurl(
      '/debts',
      'POST',
      '{"name":"Car loan","kind":"auto","original_balance":"15000.00","balance":"12000.00","balance_as_of":"2026-01-01","apr":"5.5","required_payment":"350.00"}',
      '-H "Idempotency-Key: 77777777-7777-4777-8777-777777777777"',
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
    summary: 'Update any fields on an existing debt.',
    body:
      'Send any of the same fields as create. Aliases accepted: `interest_rate` (maps to `apr`), `minimum_payment` (maps to `required_payment`) — never send both names for the same value. Optional: `link_line_item_id` (sets `line_items.debt_id` on that envelope), `unlink_line_item_id` (clears the link when it points at this debt) — those need `budget:write` as well as `debts:write`. Empty body returns the current debt (200). Unknown fields return 422.',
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
    summary: 'Remove a debt from your household.',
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
    summary: 'List keys you created — you see the label and scopes, never the full secret.',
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
      'Create another API key. The full token is only in this response once. A key cannot include permissions it does not already have.',
    body: 'Send `label` (text, max 80 characters) and `scopes` (array of scope ids).',
    exampleRequest: authCurl(
      '/api-keys',
      'POST',
      '{"label":"Advisor","scopes":["budget:read","budget:write"]}',
      '-H "Idempotency-Key: 88888888-8888-4888-8888-888888888888"',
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
    summary: 'Turn off a key so it stops working. Revoked keys return 401 if used again.',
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
    intro: API_GROUP_INTROS[group],
    endpoints: map.get(group) ?? [],
  }));
}