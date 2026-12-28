import type { Sql, UserDb } from './db';
import type { ActivityAction, ActivityActorType, ActivityEntityType } from '@/lib/activity/types';

export type ActivityWriteInput = {
  actorType: ActivityActorType;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  monthParam?: string | null;
  summary: string;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  entityUpdatedAt?: string | null;
  reversible?: boolean;
};

export async function insertHouseholdActivity(
  sql: Sql,
  db: UserDb,
  input: ActivityWriteInput,
): Promise<string | null> {
  const result = await sql.query<{ id: string }>(
    `insert into public.household_activity (
       household_id,
       actor_type,
       actor_user_id,
       actor_api_key_id,
       actor_api_key_label,
       action,
       entity_type,
       entity_id,
       month_param,
       summary,
       before_snapshot,
       after_snapshot,
       entity_updated_at,
       reversible
     ) values (
       $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
       $11::jsonb, $12::jsonb, $13, $14
     )
     returning id`,
    [
      db.householdId,
      input.actorType,
      db.userId,
      db.apiKeyId ?? null,
      db.apiKeyLabel ?? null,
      input.action,
      input.entityType,
      input.entityId,
      input.monthParam ?? null,
      input.summary,
      input.beforeSnapshot ? JSON.stringify(input.beforeSnapshot) : null,
      input.afterSnapshot ? JSON.stringify(input.afterSnapshot) : null,
      input.entityUpdatedAt ?? null,
      input.reversible ?? true,
    ],
  );
  return result.rows[0]?.id ?? null;
}

export function actorTypeFromDb(db: UserDb): ActivityActorType {
  if (db.apiKeyId) return 'agent';
  return 'user';
}