'use server';

import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import type { ActivityAction, ActivityEntityType } from '@/lib/activity/types';
import type { Json } from '@/types/supabase';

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
  const { error } = await supabase.rpc('insert_household_activity', {
    p_actor_type: 'user',
    p_action: input.action,
    p_entity_type: input.entityType,
    p_entity_id: input.entityId,
    p_month_param: input.monthParam ?? null,
    p_summary: input.summary,
    p_before_snapshot: (input.beforeSnapshot ?? null) as Json,
    p_after_snapshot: (input.afterSnapshot ?? null) as Json,
    p_entity_updated_at: input.entityUpdatedAt ?? null,
    p_reversible: input.reversible ?? true,
    p_actor_api_key_id: null,
    p_actor_api_key_label: null,
  });

  if (error && !isMissingActivityTable(error)) {
    console.error('logUserActivity', error);
  }
}

function isMissingActivityTable(error: { code?: string; message?: string }) {
  const message = (error.message ?? '').toLowerCase();
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    error.code === '42883' ||
    message.includes('household_activity') ||
    message.includes('insert_household_activity') ||
    message.includes('does not exist')
  );
}