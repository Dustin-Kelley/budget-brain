import { createClient } from '@/utils/supabase/server';

export async function shouldShowConnectAgentCard(householdId: string) {
  const supabase = await createClient();

  const { data: agentRows, error: activityError } = await supabase
    .from('household_activity')
    .select('id')
    .eq('household_id', householdId)
    .eq('actor_type', 'agent')
    .limit(1);

  if (!activityError && agentRows && agentRows.length > 0) {
    return false;
  }

  const { data: keys } = await supabase
    .from('api_keys')
    .select('last_used_at')
    .eq('household_id', householdId)
    .is('revoked_at', null);

  const used = (keys ?? []).some((key) => key.last_used_at);
  return !used;
}