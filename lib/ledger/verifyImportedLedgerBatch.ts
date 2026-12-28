import type { Sql } from '@/lib/api/db';
import type { ImportBatchSnapshot } from '@/lib/import/types';

/** Postgres `any($1::uuid[])` chunk size (body param, not URL). */
export const VERIFY_IMPORTED_LEDGER_CHUNK_SIZE = 500;

export async function verifyImportedLedgerBatchRows(
  sql: Sql,
  householdId: string,
  accountId: string,
  claimed: ImportBatchSnapshot['transactions'],
): Promise<ImportBatchSnapshot['transactions']> {
  if (claimed.length === 0) return [];

  const ids = claimed.map((row) => row.id);
  const verified: ImportBatchSnapshot['transactions'] = [];

  for (let i = 0; i < ids.length; i += VERIFY_IMPORTED_LEDGER_CHUNK_SIZE) {
    const chunk = ids.slice(i, i + VERIFY_IMPORTED_LEDGER_CHUNK_SIZE);
    const result = await sql.query<{ id: string; updated_at: string | null }>(
      `select id, updated_at
       from public.ledger_transactions
       where household_id = $2::uuid
         and account_id = $3::uuid
         and source = 'import'
         and id = any($1::uuid[])`,
      [chunk, householdId, accountId],
    );

    if (result.rows.length !== chunk.length) {
      throw new Error('Import batch could not be verified. Try importing again.');
    }

    for (const row of result.rows) {
      verified.push({ id: row.id, updated_at: row.updated_at });
    }
  }

  return verified;
}