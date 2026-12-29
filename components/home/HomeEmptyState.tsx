'use client';

import Link from 'next/link';
import { Icon } from '@/components/shell/Icon';
import {
  EmptyStatePanel,
  emptyStateButtonClass,
} from '@/components/bb/EmptyStatePanel';
import { useNavMode } from '@/components/shell/AppFrame';
import { withMonth } from '@/lib/budget/month';

export function HomeEmptyState({ monthParam }: { monthParam: string }) {
  const { mode } = useNavMode();
  const topBar = mode === 'top';
  const planHref = withMonth('/plan', monthParam);

  return (
    <EmptyStatePanel
      testId='empty-state-home'
      topBar={topBar}
      title="Let's set up your budget"
      body="Add this month's income to get started."
      icon={
        <Icon
          name='house'
          size={36}
          strokeWidth={1.9}
        />
      }
      actions={
        <>
          <Link
            href={planHref}
            className={emptyStateButtonClass(true)}
          >
            Add income
          </Link>
          <Link
            href='/settings#agents'
            className={emptyStateButtonClass(false)}
          >
            Connect your agent
          </Link>
        </>
      }
    />
  );
}