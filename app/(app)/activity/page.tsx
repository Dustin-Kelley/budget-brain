import Link from 'next/link';
import { redirect } from 'next/navigation';

import { ActivityFeed, type ActivityListItem } from '@/components/activity/ActivityFeed';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { createClient } from '@/utils/supabase/server';

export default async function ActivityPage() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from('household_activity')
    .select(
      'id, created_at, actor_type, actor_api_key_label, summary, month_param, reversible, reverted_at, entity_type',
    )
    .eq('household_id', currentUser.household_id)
    .order('created_at', { ascending: false })
    .limit(80);

  const items: ActivityListItem[] = (rows ?? []).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    actorLabel:
      row.actor_type === 'agent'
        ? row.actor_api_key_label?.trim() || 'Your agent'
        : 'You',
    summary: row.summary,
    month: row.month_param,
    canUndo: Boolean(
      row.reversible &&
        !row.reverted_at &&
        (row.actor_type === 'agent' || row.entity_type === 'import_batch'),
    ),
    revertedAt: row.reverted_at,
  }));

  return (
    <div className='flex max-w-[720px] flex-col gap-5'>
      <div>
        <span className='bb-kicker'>Household</span>
        <h1 className='bb-title mt-1.5'>Activity</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          Recent changes from you and connected agents. Undo reverts an agent write or a CSV import
          batch when nothing imported has changed since.
        </p>
        <p className='mt-2 text-[13px] text-[var(--bb-dim)]'>
          <Link href='/onboarding' className='underline underline-offset-2'>
            Connect your agent
          </Link>{' '}
          ·{' '}
          <Link href='/docs/api' className='underline underline-offset-2'>
            API docs
          </Link>
        </p>
      </div>

      {error ? (
        <p className='text-[13px] text-[var(--bb-sub)]'>
          Activity needs the latest database migration applied locally.
        </p>
      ) : (
        <ActivityFeed items={items} />
      )}
    </div>
  );
}