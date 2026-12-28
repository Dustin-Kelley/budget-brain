import type { UserDb } from '@/lib/api/db';
import type { ActivityRow } from '@/lib/activity/types';
import { problem, type ApiResult } from '@/lib/api/problems';

function parseMoney(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Number(value);
  return 0;
}

async function currentEntityUpdatedAt(
  db: UserDb,
  entityType: ActivityRow['entity_type'],
  entityId: string,
): Promise<string | null> {
  const table =
    entityType === 'transaction'
      ? 'transactions'
      : entityType === 'line_item'
        ? 'line_items'
        : entityType === 'category'
          ? 'categories'
          : 'income';
  const result = await db.sql.query<{ updated_at: string | null }>(
    `select updated_at from public.${table} where id = $1`,
    [entityId],
  );
  return result.rows[0]?.updated_at ?? null;
}

export async function undoHouseholdActivity(db: UserDb, activityId: string): Promise<ApiResult> {
  const locked = await db.sql.query<ActivityRow>(
    `select *
     from public.household_activity
     where id = $1 and household_id = $2
     for update`,
    [activityId, db.householdId],
  );
  const row = locked.rows[0];
  if (!row) {
    return problem(404, 'not-found', 'Not found', 'That activity entry was not found.');
  }
  if (row.reverted_at) {
    return problem(409, 'conflict', 'Already undone', 'This change was already reverted.');
  }
  if (row.actor_type !== 'agent') {
    return problem(403, 'forbidden', 'Cannot undo', 'Only agent changes can be undone from here.');
  }
  if (!row.reversible) {
    return problem(409, 'conflict', 'Not reversible', row.revert_error ?? 'This change cannot be undone.');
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

  if (row.action === 'update' && row.entity_updated_at && exists) {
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

  try {
    if (row.action === 'create') {
      await deleteEntity(db, row.entity_type, row.entity_id);
    } else if (row.action === 'delete') {
      await restoreEntity(db, row.entity_type, row.before_snapshot);
    } else if (row.action === 'update') {
      await applySnapshot(db, row.entity_type, row.before_snapshot);
    }

    await db.sql.query(
      `update public.household_activity
       set reverted_at = now(), revert_error = null
       where id = $1`,
      [row.id],
    );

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
    const message = error instanceof Error ? error.message : 'Undo failed';
    await markRevertFailed(db, row.id, message);
    return problem(500, 'internal-error', 'Undo failed', message);
  }
}

async function markRevertFailed(db: UserDb, id: string, message: string) {
  await db.sql.query(
    `update public.household_activity set revert_error = $2 where id = $1`,
    [id, message.slice(0, 500)],
  );
}

async function deleteEntity(db: UserDb, entityType: ActivityRow['entity_type'], id: string) {
  const table =
    entityType === 'transaction'
      ? 'transactions'
      : entityType === 'line_item'
        ? 'line_items'
        : entityType === 'category'
          ? 'categories'
          : 'income';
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