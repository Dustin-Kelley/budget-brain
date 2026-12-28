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
    `select public.insert_household_activity(
       $1, $2, $3, $4, $5, $6,
       $7::jsonb, $8::jsonb, $9, $10, $11, $12
     ) as id`,
    [
      input.actorType,
      input.action,
      input.entityType,
      input.entityId,
      input.monthParam ?? null,
      input.summary,
      input.beforeSnapshot ? JSON.stringify(input.beforeSnapshot) : null,
      input.afterSnapshot ? JSON.stringify(input.afterSnapshot) : null,
      input.entityUpdatedAt ?? null,
      input.reversible ?? true,
      db.apiKeyId ?? null,
      db.apiKeyLabel ?? null,
    ],
  );
  return result.rows[0]?.id ?? null;
}

export function actorTypeFromDb(db: UserDb): ActivityActorType {
  if (db.apiKeyId) return 'agent';
  return 'user';
}