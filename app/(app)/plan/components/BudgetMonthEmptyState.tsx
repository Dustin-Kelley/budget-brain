'use client';

import { Icon } from '@/components/shell/Icon';
import {
  EmptyStatePanel,
  emptyStateButtonClass,
} from '@/components/bb/EmptyStatePanel';
import { monthNameFromLabel } from '@/lib/budget/monthShort';
import { useNavMode } from '@/components/shell/AppFrame';

export function BudgetMonthEmptyState({
  monthLabel,
  previousLabel,
  canCopy,
  confirmCopy,
  copying,
  starting,
  onStart,
  onAskCopy,
  onCancelCopy,
  onCopy,
}: {
  monthLabel: string;
  previousLabel: string;
  canCopy: boolean;
  confirmCopy: boolean;
  copying: boolean;
  starting: boolean;
  onStart: () => void;
  onAskCopy: () => void;
  onCancelCopy: () => void;
  onCopy: () => void;
}) {
  const { mode } = useNavMode();
  const topBar = mode === 'top';
  const monthName = monthNameFromLabel(monthLabel);
  const prevName = monthNameFromLabel(previousLabel);

  if (confirmCopy) {
    return (
      <EmptyStatePanel
        testId='empty-state-budget'
        topBar={topBar}
        title={`No budget for ${monthName} yet`}
        body='This replaces any income already entered for this month.'
        icon={
          <Icon
            name='target'
            size={36}
            strokeWidth={1.9}
          />
        }
        actions={
          <>
            <button
              type='button'
              className={emptyStateButtonClass(true)}
              disabled={copying}
              onClick={onCopy}
            >
              {copying ? 'Copying…' : `Copy ${prevName}`}
            </button>
            <button
              type='button'
              className={emptyStateButtonClass(false)}
              disabled={copying}
              onClick={onCancelCopy}
            >
              Cancel
            </button>
          </>
        }
      />
    );
  }

  return (
    <EmptyStatePanel
      testId='empty-state-budget'
      topBar={topBar}
      title={`No budget for ${monthName} yet`}
      body='Start one here, or plan it with your agent.'
      icon={
        <Icon
          name='target'
          size={36}
          strokeWidth={1.9}
        />
      }
      actions={
        <>
          <button
            type='button'
            className={emptyStateButtonClass(true)}
            disabled={starting}
            onClick={onStart}
          >
            {starting ? 'Starting…' : 'Start budget'}
          </button>
          {canCopy ? (
            <button
              type='button'
              className={emptyStateButtonClass(false)}
              onClick={onAskCopy}
            >
              Copy {prevName}
            </button>
          ) : null}
        </>
      }
    />
  );
}