'use server';

import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import type { ActivityAction, ActivityEntityType } from '@/lib/activity/types';
import type { Database } from '@/supabase/supabase';

type ActivityInsert = Database['public']['Tables']['household_activity']['Insert'];

export async function logUserActivity(input: {
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  monthParam?: string | null;
  summary: string;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  entityUpdatedAt?: string | null;
  reversible?: boolean;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) return;

  const supabase = await createClient();
  const row: ActivityInsert = {
    household_id: currentUser.household_id,
    actor_type: 'user',
    actor_user_id: currentUser.id,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    month_param: input.monthParam ?? null,
    summary: input.summary,
    before_snapshot: (input.beforeSnapshot ?? null) as ActivityInsert['before_snapshot'],
    after_snapshot: (input.afterSnapshot ?? null) as ActivityInsert['after_snapshot'],
    entity_updated_at: input.entityUpdatedAt ?? null,
    reversible: input.reversible ?? true,
  };
  const { error } = await supabase.from('household_activity').insert(row);

  if (error && !isMissingActivityTable(error)) {
    console.error('logUserActivity', error);
  }
}

function isMissingActivityTable(error: { code?: string; message?: string }) {
  const message = (error.message ?? '').toLowerCase();
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    message.includes('household_activity') ||
    message.includes('does not exist')
  );
}