import type { ActivityRow } from '@/lib/activity/types';
import { undoHouseholdActivity } from '@/lib/activity/undo';
import type { UserDb } from './db';
import { type ApiResult } from './problems';

function activityJson(row: ActivityRow) {
  return {
    id: row.id,
    household_id: row.household_id,
    created_at: row.created_at,
    actor: {
      type: row.actor_type,
      user_id: row.actor_user_id,
      api_key_id: row.actor_api_key_id,
      api_key_label: row.actor_api_key_label,
    },
    action: row.action,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    month: row.month_param,
    summary: row.summary,
    reversible:
      row.reversible && !row.reverted_at && row.actor_type === 'agent',
    reverted_at: row.reverted_at,
    revert_error: row.revert_error,
  };
}

export async function listActivity(db: UserDb, url: URL): Promise<ApiResult> {
  const limitRaw = url.searchParams.get('limit');
  let limit = 50;
  if (limitRaw) {
    const parsed = Number(limitRaw);
    if (Number.isFinite(parsed) && parsed > 0) limit = Math.min(100, Math.floor(parsed));
  }
  const since = url.searchParams.get('since');

  const params: unknown[] = [db.householdId];
  let filter = '';
  if (since) {
    params.push(since);
    filter = `and created_at > $${params.length}::timestamptz`;
  }
  params.push(limit);

  const result = await db.sql.query<ActivityRow>(
    `select *
     from public.household_activity
     where household_id = $1 ${filter}
     order by created_at desc
     limit $${params.length}`,
    params,
  );

  return {
    status: 200,
    body: {
      household_id: db.householdId,
      data: result.rows.map(activityJson),
    },
  };
}

export async function undoActivity(db: UserDb, id: string): Promise<ApiResult> {
  return undoHouseholdActivity(db, id);
}

export async function getLatestAgentActivity(db: UserDb, since?: string): Promise<ActivityRow | null> {
  const params: unknown[] = [db.householdId];
  let filter = '';
  if (since) {
    params.push(since);
    filter = `and created_at > $${params.length}::timestamptz`;
  }
  const result = await db.sql.query<ActivityRow>(
    `select *
     from public.household_activity
     where household_id = $1 and actor_type = 'agent' ${filter}
     order by created_at desc
     limit 1`,
    params,
  );
  return result.rows[0] ?? null;
}