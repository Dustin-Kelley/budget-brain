import type { UserDb } from './db';
import { isRecord } from './fields';
import { hashBody, isUuidV4 } from './keys';
import { problem, type ApiResult } from './problems';

type BeginRow = {
  state: string;
  id?: string;
  status?: number;
  body?: unknown;
  reason?: string;
};

export async function withCreateIdempotency(
  db: UserDb,
  header: string | null,
  route: string,
  body: unknown,
  run: () => Promise<ApiResult>,
): Promise<ApiResult> {
  const key = header?.trim() ?? '';
  if (!key) {
    return problem(
      400,
      'idempotency-key',
      'Idempotency key required',
      'Send an Idempotency-Key header with a UUID v4.',
    );
  }
  if (!isUuidV4(key)) {
    return problem(
      400,
      'idempotency-key',
      'Idempotency key required',
      'Idempotency-Key must be a UUID v4.',
    );
  }

  const begun = await db.sql.query<{ result: BeginRow }>(
    `select bb_private.begin_idempotency($1::uuid, $2, $3) as result`,
    [key, route, hashBody(body ?? {})],
  );
  const result = begun.rows[0]?.result;
  if (!result) {
    return problem(
      500,
      'internal-error',
      'Something went wrong',
      'The request could not be completed.',
    );
  }
  if (result.state === 'replay') {
    if (isRecord(result.body) && result.body.token_omitted === true) {
      return problem(
        409,
        'idempotency-conflict',
        'Key already created',
        'This API key was already created. The token was shown once and is not stored.',
      );
    }
    return { status: result.status ?? 200, body: result.body ?? {} };
  }
  if (result.state === 'conflict') {
    const pending = result.reason === 'pending';
    const detail = pending
      ? 'This Idempotency-Key is already in progress.'
      : 'This Idempotency-Key was already used with a different request.';
    return problem(409, 'idempotency-conflict', 'Idempotency conflict', detail);
  }

  const outcome = await run();
  await db.sql.query(
    `select bb_private.finish_idempotency($1::uuid, $2, $3::jsonb)`,
    [result.id, outcome.status, JSON.stringify(bodyForStorage(outcome.body))],
  );
  return outcome;
}

/** The bearer token is shown once. It is never written to the idempotency store. */
function bodyForStorage(body: unknown): unknown {
  if (!isRecord(body) || !('token' in body)) return body ?? null;
  const stored: Record<string, unknown> = { token_omitted: true };
  for (const [key, value] of Object.entries(body)) {
    if (key === 'token') continue;
    stored[key] = value;
  }
  return stored;
}
