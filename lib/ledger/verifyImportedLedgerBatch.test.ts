import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import type { Sql } from '@/lib/api/db';
import {
  VERIFY_IMPORTED_LEDGER_CHUNK_SIZE,
  verifyImportedLedgerBatchRows,
} from './verifyImportedLedgerBatch';

function makeIds(count: number) {
  return Array.from({ length: count }, () => randomUUID());
}

test('verifyImportedLedgerBatchRows handles more than 500 ids via SQL any()', async () => {
  const total = VERIFY_IMPORTED_LEDGER_CHUNK_SIZE + 120;
  const ids = makeIds(total);
  let callCount = 0;

  const sql = {
    async query(text: string, params?: unknown[]) {
      callCount += 1;
      assert.match(text, /id = any\(\$1::uuid\[\]\)/);
      const chunk = params?.[0] as string[];
      assert.ok(chunk.length <= VERIFY_IMPORTED_LEDGER_CHUNK_SIZE);
      return {
        rows: chunk.map((id) => ({ id, updated_at: '2026-01-01T00:00:00.000Z' })),
        rowCount: chunk.length,
        command: 'SELECT',
        oid: 0,
        fields: [],
      };
    },
  } as Sql;

  const householdId = randomUUID();
  const accountId = randomUUID();
  const claimed = ids.map((id) => ({ id, updated_at: null }));

  const verified = await verifyImportedLedgerBatchRows(
    sql,
    householdId,
    accountId,
    claimed,
  );

  assert.equal(verified.length, total);
  assert.equal(callCount, 2);
});