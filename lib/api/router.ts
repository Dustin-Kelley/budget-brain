import { randomBytes } from 'node:crypto';
import {
  budgetMonthContext,
  copyPreviousMonth,
  createCategory,
  createIncome,
  createLineItem,
  createTransaction,
  deleteCategory,
  deleteIncome,
  deleteLineItem,
  deleteTransaction,
  ensureDefaults,
  homeContext,
  householdSync,
  listCategories,
  listIncome,
  listTransactions,
  reorderCategory,
  updateCategory,
  updateIncome,
  updateLineItem,
  updateTransaction,
} from './budgetData';
import { lookupApiKey, resolveDatabaseUrl, touchApiKey, withUser } from './db';
import {
  createDebt,
  debtContext,
  deleteDebt,
  getDebt,
  listDebts,
  migrationProblem,
  updateDebt,
} from './debtData';
import { LLMS_TXT, openApiDocument } from './discovery';
import { isMissingMigration, isRecord, unknownField } from './fields';
import { withCreateIdempotency } from './idempotency';
import {
  createApiKeyRecord,
  getHousehold,
  getMe,
  listApiKeys,
  revokeApiKeyRecord,
} from './identityData';
import { listActivity, undoActivity } from './activityData';
import { hashApiKey } from './keys';
import { problem, validation, type ApiResult } from './problems';
import { type ApiScope } from './scopes';

type RouteMatch = {
  scope: ApiScope;
  create?: boolean;
  run: (
    db: Parameters<Parameters<typeof withUser>[1]>[0],
    body: Record<string, unknown>,
    url: URL,
    callerScopes: string[],
  ) => Promise<ApiResult>;
};

function matchRoute(method: string, parts: string[], url: URL): RouteMatch | 'missing' | ApiResult {
  const [a, b, c, d] = parts;

  if (method === 'GET' && a === 'me' && !b) {
    return { scope: 'profile:read', run: (db) => getMe(db) };
  }
  if (method === 'GET' && a === 'me' && b === 'household' && !c) {
    return { scope: 'profile:read', run: (db) => getHousehold(db) };
  }
  if (method === 'GET' && a === 'household' && b === 'sync' && !c) {
    return { scope: 'budget:read', run: (db) => householdSync(db) };
  }
  if (method === 'GET' && a === 'context' && b === 'budget-month' && !c) {
    const month = url.searchParams.get('month');
    if (!month) return problem(400, 'bad-request', 'Month required', 'Pass month=January-2026.');
    const include = url.searchParams.get('include') === 'transactions';
    return {
      scope: 'budget:read',
      run: (db) => budgetMonthContext(db, month, include),
    };
  }
  if (method === 'GET' && a === 'context' && b === 'home' && !c) {
    const month = url.searchParams.get('month');
    if (!month) return problem(400, 'bad-request', 'Month required', 'Pass month=January-2026.');
    return { scope: 'budget:read', run: (db) => homeContext(db, month) };
  }
  if (method === 'GET' && a === 'context' && b === 'debts' && !c) {
    return { scope: 'debts:read', run: (db) => debtContext(db) };
  }
  if (method === 'GET' && a === 'context' && b === 'debts' && c && !d) {
    return { scope: 'debts:read', run: (db) => getDebt(db, c) };
  }
  if (a === 'budget-months' && b && c === 'income' && !d) {
    if (method === 'GET') return { scope: 'budget:read', run: (db) => listIncome(db, b) };
    if (method === 'POST') {
      return {
        scope: 'budget:write',
        create: true,
        run: (db, body) => createIncome(db, b, body),
      };
    }
  }
  if (a === 'income' && b && !c) {
    if (method === 'PATCH') {
      return { scope: 'budget:write', run: (db, body) => updateIncome(db, b, body) };
    }
    if (method === 'DELETE') return { scope: 'budget:write', run: (db) => deleteIncome(db, b) };
  }
  if (a === 'budget-months' && b && c === 'categories' && !d) {
    if (method === 'GET') return { scope: 'budget:read', run: (db) => listCategories(db, b) };
    if (method === 'POST') {
      return {
        scope: 'budget:write',
        create: true,
        run: (db, body) => createCategory(db, b, body),
      };
    }
  }
  if (a === 'categories' && b && c === 'reorder' && !d && method === 'POST') {
    return { scope: 'budget:write', run: (db, body) => reorderCategory(db, b, body) };
  }
  if (a === 'categories' && b && c === 'items' && !d && method === 'POST') {
    return {
      scope: 'budget:write',
      create: true,
      run: (db, body) => createLineItem(db, b, body),
    };
  }
  if (a === 'categories' && b && !c) {
    if (method === 'PATCH') {
      return { scope: 'budget:write', run: (db, body) => updateCategory(db, b, body) };
    }
    if (method === 'DELETE') {
      return { scope: 'budget:write', run: (db) => deleteCategory(db, b) };
    }
  }
  if (a === 'line-items' && b && !c) {
    if (method === 'PATCH') {
      return { scope: 'budget:write', run: (db, body) => updateLineItem(db, b, body) };
    }
    if (method === 'DELETE') {
      return { scope: 'budget:write', run: (db) => deleteLineItem(db, b) };
    }
  }
  if (a === 'budget-months' && b && c === 'transactions' && !d) {
    if (method === 'GET') {
      return { scope: 'budget:read', run: (db, _body, requestUrl) => listTransactions(db, b, requestUrl) };
    }
    if (method === 'POST') {
      return {
        scope: 'budget:write',
        create: true,
        run: (db, body) => createTransaction(db, b, body),
      };
    }
  }
  if (a === 'budget-transactions' && b && !c) {
    if (method === 'PATCH') {
      return { scope: 'budget:write', run: (db, body) => updateTransaction(db, b, body) };
    }
    if (method === 'DELETE') {
      return { scope: 'budget:write', run: (db) => deleteTransaction(db, b) };
    }
  }
  if (a === 'budget-months' && b && c === 'copy-previous' && !d && method === 'POST') {
    return {
      scope: 'budget:write',
      create: true,
      run: (db, body) => {
        const extra = unknownField(body, []);
        if (extra) return Promise.resolve(validation(`Unknown field ${extra}.`, extra));
        return copyPreviousMonth(db, b);
      },
    };
  }
  if (a === 'budget-months' && b && c === 'ensure-defaults' && !d && method === 'POST') {
    return {
      scope: 'budget:write',
      create: true,
      run: (db, body) => {
        const extra = unknownField(body, []);
        if (extra) return Promise.resolve(validation(`Unknown field ${extra}.`, extra));
        return ensureDefaults(db, b);
      },
    };
  }
  if (a === 'debts' && !b) {
    if (method === 'GET') return { scope: 'debts:read', run: (db) => listDebts(db) };
    if (method === 'POST') {
      return { scope: 'debts:write', create: true, run: (db, body) => createDebt(db, body) };
    }
  }
  if (a === 'debts' && b && !c) {
    if (method === 'GET') return { scope: 'debts:read', run: (db) => getDebt(db, b) };
    if (method === 'PATCH') {
      return {
        scope: 'debts:write',
        run: (db, body, _url, callerScopes) => updateDebt(db, b, body, callerScopes),
      };
    }
    if (method === 'DELETE') return { scope: 'debts:write', run: (db) => deleteDebt(db, b) };
  }
  if (a === 'api-keys' && !b) {
    if (method === 'GET') return { scope: 'profile:read', run: (db) => listApiKeys(db) };
    if (method === 'POST') {
      return {
        scope: 'profile:write',
        create: true,
        run: (db, body, _url, callerScopes) => createApiKeyRecord(db, body, callerScopes),
      };
    }
  }
  if (a === 'api-keys' && b && !c && method === 'DELETE') {
    return { scope: 'profile:write', run: (db) => revokeApiKeyRecord(db, b) };
  }
  if (a === 'activity' && !b && method === 'GET') {
    return { scope: 'budget:read', run: (db, _body, requestUrl) => listActivity(db, requestUrl) };
  }
  if (a === 'activity' && b && c === 'undo' && !d && method === 'POST') {
    return { scope: 'budget:write', run: (db) => undoActivity(db, b) };
  }

  return 'missing';
}

function bearerToken(request: Request) {
  const header = request.headers.get('authorization')?.trim() ?? '';
  const match = /^Bearer\s+(bb_(?:live|test)_[A-Za-z0-9_-]+)$/.exec(header);
  if (!match) return null;
  return match[1];
}

async function readJsonBody(
  request: Request,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; result: ApiResult }> {
  const text = await request.text();
  if (!text.trim()) return { ok: true, body: {} };
  if (text.length > 65_536) {
    return {
      ok: false,
      result: problem(400, 'bad-request', 'Request too large', 'Send a smaller JSON body.'),
    };
  }
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!isRecord(parsed)) {
      return {
        ok: false,
        result: problem(400, 'bad-request', 'Malformed JSON', 'Send a JSON object.'),
      };
    }
    return { ok: true, body: parsed };
  } catch {
    return {
      ok: false,
      result: problem(400, 'bad-request', 'Malformed JSON', 'The body is not valid JSON.'),
    };
  }
}

function toResponse(result: ApiResult, requestId: string) {
  let body: unknown = result.body;
  if (body && typeof body === 'object' && !Array.isArray(body) && result.status >= 400) {
    const record = { ...(body as Record<string, unknown>) };
    if (!('request_id' in record)) record.request_id = requestId;
    body = record;
  }
  const headers = new Headers();
  headers.set(
    'content-type',
    result.status >= 400 ? 'application/problem+json' : 'application/json',
  );
  headers.set('cache-control', 'no-store');
  headers.set('x-request-id', requestId);
  return new Response(JSON.stringify(body), { status: result.status, headers });
}

function textResponse(body: string, contentType: string) {
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': contentType,
      'cache-control': 'no-store',
    },
  });
}

export async function handleAgentRequest(request: Request, path: string[]) {
  const requestId = `req_${randomBytes(9).toString('base64url')}`;
  const url = new URL(request.url);
  const parts = path.filter((part) => part.length > 0);

  if (request.method === 'GET' && parts.length === 1 && parts[0] === 'health') {
    return textResponse(JSON.stringify({ status: 'ok' }), 'application/json');
  }
  if (request.method === 'GET' && parts.length === 1 && parts[0] === 'llms.txt') {
    return textResponse(LLMS_TXT, 'text/plain; charset=utf-8');
  }
  if (request.method === 'GET' && parts.length === 1 && parts[0] === 'openapi.json') {
    return textResponse(
      JSON.stringify(openApiDocument(url.origin)),
      'application/json',
    );
  }

  const matched = matchRoute(request.method, parts, url);
  if (matched === 'missing') {
    return toResponse(
      problem(404, 'not-found', 'Not found', 'That route is not in this API version.'),
      requestId,
    );
  }
  if ('status' in matched) return toResponse(matched, requestId);

  if (!resolveDatabaseUrl()) {
    return toResponse(migrationProblem(), requestId);
  }

  const token = bearerToken(request);
  if (!token) {
    return toResponse(
      problem(401, 'unauthorized', 'Unauthorized', 'Send Authorization: Bearer bb_live_...'),
      requestId,
    );
  }

  let key;
  try {
    key = await lookupApiKey(hashApiKey(token));
  } catch (error) {
    if (isMissingMigration(error)) return toResponse(migrationProblem(), requestId);
    console.error(error);
    return toResponse(
      problem(503, 'unavailable', 'Database unavailable', 'The API database could not be reached.'),
      requestId,
    );
  }

  if (!key || key.revoked_at) {
    const detail = key?.revoked_at
      ? 'This API key was revoked.'
      : 'Missing or invalid API key.';
    return toResponse(problem(401, 'unauthorized', 'Unauthorized', detail), requestId);
  }

  if (!key.scopes.includes(matched.scope)) {
    return toResponse(
      problem(403, 'forbidden', 'Insufficient scope', `This key needs ${matched.scope}.`),
      requestId,
    );
  }

  try {
    await touchApiKey(key.id);
  } catch (error) {
    console.error(error);
  }

  let body: Record<string, unknown> = {};
  if (request.method === 'POST' || request.method === 'PATCH') {
    const parsed = await readJsonBody(request);
    if (!parsed.ok) return toResponse(parsed.result, requestId);
    body = parsed.body;
  }

  try {
    const result = await withUser(key.user_id, async (db) => {
      if (db.householdId !== key.household_id) {
        return problem(
          403,
          'forbidden',
          'Wrong household',
          'This API key was issued for a different household.',
        );
      }
      if (!matched.create) return matched.run(db, body, url, key.scopes);
      const route = `${request.method} /${parts.join('/')}`;
      return withCreateIdempotency(
        db,
        request.headers.get('idempotency-key'),
        route,
        body,
        () => matched.run(db, body, url, key.scopes),
      );
    }, { id: key.id, label: key.label });
    return toResponse(result, requestId);
  } catch (error) {
    if (isMissingMigration(error)) return toResponse(migrationProblem(), requestId);
    const message = error instanceof Error ? error.message : '';
    if (message === 'API key user has no household') {
      return toResponse(
        problem(403, 'forbidden', 'No household', 'This user is not in a household.'),
        requestId,
      );
    }
    console.error(error);
    return toResponse(
      problem(500, 'internal-error', 'Something went wrong', 'The request could not be completed.'),
      requestId,
    );
  }
}
