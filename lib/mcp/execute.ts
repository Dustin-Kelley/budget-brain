import { randomUUID } from 'node:crypto';
import type { ApiCaller } from '@/lib/api/authenticate';
import { callerHasScope } from '@/lib/api/authenticate';
import { withCreateIdempotency } from '@/lib/api/idempotency';
import { withUser, type UserDb } from '@/lib/api/db';
import { type ApiResult } from '@/lib/api/problems';
import { type ApiScope } from '@/lib/api/scopes';

export async function withApiCaller<T>(
  caller: ApiCaller,
  scope: ApiScope,
  fn: (db: UserDb) => Promise<T>,
): Promise<T | { error: string; status: number }> {
  if (!callerHasScope(caller, scope)) {
    return { error: `This connection needs the ${scope} scope.`, status: 403 };
  }
  if (caller.kind === 'oauth' && caller.householdId) {
    // household validated in withUser
  }
  return withUser(
    caller.userId,
    async (db) => {
      if (db.householdId !== caller.householdId) {
        throw new Error('Wrong household');
      }
      return fn(db);
    },
    { id: caller.apiKeyId, label: caller.apiKeyLabel },
  );
}

export async function runCreate(
  db: UserDb,
  route: string,
  body: Record<string, unknown>,
  run: () => Promise<ApiResult>,
): Promise<ApiResult> {
  return withCreateIdempotency(db, randomUUID(), route, body, run);
}

export function jsonToolContent(value: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
  };
}

export function toolError(message: string) {
  return {
    isError: true as const,
    content: [{ type: 'text' as const, text: message }],
  };
}

export async function mapApiResult(result: ApiResult) {
  if (result.status >= 400) {
    const body = result.body as { detail?: string; title?: string };
    const message = body.detail ?? body.title ?? 'Request failed';
    return toolError(message);
  }
  return jsonToolContent(result.body);
}