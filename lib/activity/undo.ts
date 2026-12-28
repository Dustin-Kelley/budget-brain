import type { UserDb } from '@/lib/api/db';
import type { ActivityRow } from '@/lib/activity/types';
import type { ImportBatchSnapshot } from '@/lib/import/types';
import { problem, type ApiResult } from '@/lib/api/problems';

function parseMoney(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  return 0;
}

async function currentEntityUpdatedAt(
  db: UserDb,
  entityType: ActivityRow['entity_type'] | 'ledger_transaction',
  entityId: string,
): Promise<string | null> {
  const table = entityTable(entityType);
  const result = await db.sql.query<{ updated_at: string | null }>(
    `select updated_at from public.${table} where id = $1`,
    [entityId],
  );
  return result.rows[0]?.updated_at ?? null;
}

export async function undoHouseholdActivity(db: UserDb, activityId: string): Promise<ApiResult> {
  const locked = await db.sql.query<ActivityRow>(
    `select * from public.lock_household_activity_for_undo($1::uuid)`,
    [activityId],
  );
  const row = locked.rows[0];
  if (!row) {
    return problem(404, 'not-found', 'Not found', 'That activity entry was not found.');
  }
  if (row.reverted_at) {
    return problem(409, 'conflict', 'Already undone', 'This change was already reverted.');
  }
  const userImportBatch =
    row.actor_type === 'user' && row.entity_type === 'import_batch';
  if (row.actor_type !== 'agent' && !userImportBatch) {
    return problem(403, 'forbidden', 'Cannot undo', 'Only agent changes can be undone from here.');
  }
  if (!row.reversible) {
    return problem(409, 'conflict', 'Not reversible', row.revert_error ?? 'This change cannot be undone.');
  }

  if (row.entity_type === 'import_batch' && row.action === 'create') {
    return undoImportBatch(db, row);
  }

  const exists = await currentEntityUpdatedAt(db, row.entity_type, row.entity_id);
  if (row.action !== 'create' && !exists) {
    await markRevertFailed(db, row.id, 'The record was deleted since this change.');
    return problem(
      409,
      'conflict',
      'Record missing',
      'That record was deleted since this change, so undo is not available.',
    );
  }

  if (row.action === 'create' && !exists) {
    return problem(
      409,
      'conflict',
      'Record missing',
      'That record is already gone, so there is nothing to undo.',
    );
  }

  if (row.entity_updated_at && exists) {
    const stamp = new Date(row.entity_updated_at).getTime();
    const current = new Date(exists).getTime();
    if (!Number.isNaN(stamp) && !Number.isNaN(current) && stamp !== current) {
      return problem(
        409,
        'conflict',
        'Record changed',
        'Someone changed this record after your agent did. Undo is blocked to avoid overwriting newer edits.',
      );
    }
  }

  if (row.action === 'create') {
    const blocked = await createUndoBlocked(db, row.entity_type, row.entity_id);
    if (blocked) return blocked;
  }

  await db.sql.query('savepoint bb_activity_undo');
  try {
    if (row.action === 'create') {
      await deleteEntity(db, row.entity_type, row.entity_id);
    } else if (row.action === 'delete') {
      await restoreEntity(db, row.entity_type, row.before_snapshot);
    } else if (row.action === 'update') {
      await applySnapshot(db, row.entity_type, row.before_snapshot);
    }

    await db.sql.query('release savepoint bb_activity_undo');
    await markReverted(db, row.id);

    return {
      status: 200,
      body: {
        household_id: db.householdId,
        activity_id: row.id,
        reverted: true,
        summary: row.summary,
      },
    };
  } catch (error) {
    await db.sql.query('rollback to savepoint bb_activity_undo');
    const message = error instanceof Error ? error.message : 'Undo failed';
    await markRevertFailed(db, row.id, message);
    return problem(500, 'internal-error', 'Undo failed', message);
  }
}

async function createUndoBlocked(
  db: UserDb,
  entityType: ActivityRow['entity_type'],
  entityId: string,
): Promise<ApiResult | null> {
  if (entityType === 'category') {
    const dependants = await db.sql.query<{ count: string }>(
      `select count(*)::text as count from public.line_items where category_id = $1`,
      [entityId],
    );
    if (Number(dependants.rows[0]?.count ?? 0) > 0) {
      return problem(
        409,
        'conflict',
        'Cannot undo',
        'This group has budget items now, so undo would remove more than the agent created.',
      );
    }
  }
  if (entityType === 'line_item') {
    const dependants = await db.sql.query<{ count: string }>(
      `select count(*)::text as count from public.transactions where line_item_id = $1`,
      [entityId],
    );
    if (Number(dependants.rows[0]?.count ?? 0) > 0) {
      return problem(
        409,
        'conflict',
        'Cannot undo',
        'This item has transactions linked now, so undo is not safe.',
      );
    }
  }
  return null;
}

async function markReverted(db: UserDb, id: string) {
  await db.sql.query(`select public.mark_household_activity_reverted($1)`, [id]);
}

async function undoImportBatch(db: UserDb, row: ActivityRow): Promise<ApiResult> {
  const snapshot = row.after_snapshot as ImportBatchSnapshot | null;
  const list = snapshot?.transactions;
  if (!list?.length) {
    return problem(409, 'conflict', 'Not reversible', 'This import has nothing to undo.');
  }

  const ledger = Boolean(snapshot?.ledger);
  const entityKind = ledger ? 'ledger_transaction' : 'transaction';
  const table = entityTable(entityKind);
  const ids = list.map((entry) => entry.id);

  const currentRows = await db.sql.query<{ id: string; updated_at: string | null }>(
    `select id, updated_at from public.${table} where id = any($1::uuid[])`,
    [ids],
  );
  const byId = new Map(currentRows.rows.map((row) => [row.id, row.updated_at]));

  if (byId.size !== ids.length) {
    return problem(
      409,
      'conflict',
      'Record changed',
      'Some imported transactions were deleted or changed, so the batch cannot be undone.',
    );
  }

  for (const entry of list) {
    const current = byId.get(entry.id) ?? null;
    if (entry.updated_at && current) {
      const stamp = new Date(entry.updated_at).getTime();
      const now = new Date(current).getTime();
      if (!Number.isNaN(stamp) && !Number.isNaN(now) && stamp !== now) {
        return problem(
          409,
          'conflict',
          'Record changed',
          'Some imported transactions were edited after import, so the batch cannot be undone.',
        );
      }
    }
  }

  await db.sql.query('savepoint bb_activity_undo');
  try {
    await db.sql.query(`delete from public.${table} where id = any($1::uuid[])`, [ids]);
    await db.sql.query('release savepoint bb_activity_undo');
    await markReverted(db, row.id);
    return {
      status: 200,
      body: {
        household_id: db.householdId,
        activity_id: row.id,
        reverted: true,
        summary: row.summary,
      },
    };
  } catch (error) {
    await db.sql.query('rollback to savepoint bb_activity_undo');
    const message = error instanceof Error ? error.message : 'Undo failed';
    await markRevertFailed(db, row.id, message);
    return problem(500, 'internal-error', 'Undo failed', message);
  }
}

async function markRevertFailed(db: UserDb, id: string, message: string) {
  await db.sql.query(`select public.mark_household_activity_revert_failed($1, $2)`, [
    id,
    message.slice(0, 500),
  ]);
}

function entityTable(entityType: ActivityRow['entity_type'] | 'ledger_transaction') {
  if (entityType === 'ledger_transaction') return 'ledger_transactions';
  if (entityType === 'transaction') return 'transactions';
  if (entityType === 'line_item') return 'line_items';
  if (entityType === 'category') return 'categories';
  return 'income';
}

async function deleteEntity(
  db: UserDb,
  entityType: ActivityRow['entity_type'] | 'ledger_transaction',
  id: string,
) {
  const table = entityTable(entityType);
  const deleted = await db.sql.query(`delete from public.${table} where id = $1 returning id`, [id]);
  if (!deleted.rows[0]) throw new Error('Could not delete the record.');
}

async function restoreEntity(
  db: UserDb,
  entityType: ActivityRow['entity_type'],
  snapshot: Record<string, unknown> | null,
) {
  if (!snapshot) throw new Error('Missing snapshot.');
  if (entityType === 'transaction') {
    await db.sql.query(
      `insert into public.transactions (
         id, amount, description, date, line_item_id, type, year, month,
         household_id, created_by, external_id, updated_at
       ) values (
         $1, $2, $3, $4, $5, $6, $7, $8,
         public.current_household_id(), null, $9, coalesce($10::timestamptz, now())
       )`,
      [
        snapshot.id,
        parseMoney(snapshot.amount),
        snapshot.description,
        snapshot.date,
        snapshot.line_item_id,
        snapshot.type,
        snapshot.year,
        snapshot.month,
        snapshot.external_id,
        snapshot.updated_at,
      ],
    );
    return;
  }
  if (entityType === 'line_item') {
    await db.sql.query(
      `insert into public.line_items (
         id, name, category_id, planned_amount, month, year, due_day, debt_id, updated_at
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($9::timestamptz, now()))`,
      [
        snapshot.id,
        snapshot.name,
        snapshot.category_id,
        parseMoney(snapshot.planned_amount),
        snapshot.month,
        snapshot.year,
        snapshot.due_day,
        snapshot.debt_id,
        snapshot.updated_at,
      ],
    );
    return;
  }
  if (entityType === 'category') {
    await db.sql.query(
      `insert into public.categories (
         id, name, color, sort_order, month, year, household_id, updated_at
       ) values ($1, $2, $3, $4, $5, $6, public.current_household_id(), coalesce($7::timestamptz, now()))`,
      [
        snapshot.id,
        snapshot.name,
        snapshot.color,
        snapshot.sort_order ?? 0,
        snapshot.month,
        snapshot.year,
        snapshot.updated_at,
      ],
    );
    return;
  }
  if (entityType === 'income') {
    await db.sql.query(
      `insert into public.income (
         id, name, amount, month, year, household_id, created_by, updated_at
       ) values ($1, $2, $3, $4, $5, public.current_household_id(), auth.uid(), coalesce($6::timestamptz, now()))`,
      [
        snapshot.id,
        snapshot.name,
        parseMoney(snapshot.amount),
        snapshot.month,
        snapshot.year,
        snapshot.updated_at,
      ],
    );
  }
}

async function applySnapshot(
  db: UserDb,
  entityType: ActivityRow['entity_type'],
  snapshot: Record<string, unknown> | null,
) {
  if (!snapshot?.id) throw new Error('Missing snapshot.');
  const id = snapshot.id as string;
  if (entityType === 'transaction') {
    await db.sql.query(
      `update public.transactions
       set amount = $2, description = $3, date = $4, line_item_id = $5, type = $6,
           month = $7, year = $8, external_id = $9, updated_at = now()
       where id = $1`,
      [
        id,
        parseMoney(snapshot.amount),
        snapshot.description,
        snapshot.date,
        snapshot.line_item_id,
        snapshot.type,
        snapshot.month,
        snapshot.year,
        snapshot.external_id,
      ],
    );
    return;
  }
  if (entityType === 'line_item') {
    await db.sql.query(
      `update public.line_items
       set name = $2, category_id = $3, planned_amount = $4, due_day = $5, debt_id = $6, updated_at = now()
       where id = $1`,
      [
        id,
        snapshot.name,
        snapshot.category_id,
        parseMoney(snapshot.planned_amount),
        snapshot.due_day,
        snapshot.debt_id,
      ],
    );
    return;
  }
  if (entityType === 'category') {
    await db.sql.query(
      `update public.categories
       set name = $2, color = $3, sort_order = $4, updated_at = now()
       where id = $1`,
      [id, snapshot.name, snapshot.color, snapshot.sort_order ?? 0],
    );
    return;
  }
  if (entityType === 'income') {
    await db.sql.query(
      `update public.income set name = $2, amount = $3, updated_at = now() where id = $1`,
      [id, snapshot.name, parseMoney(snapshot.amount)],
    );
  }
}