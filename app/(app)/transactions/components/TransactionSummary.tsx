'use client';

import { formatCurrency } from '@/lib/ledger/constants';
import type { ActivitySummary } from '@/lib/budget/transactionList';

export function TransactionSummary({
  summary,
  monthLabel,
  unassignedOn,
  onUnassigned,
}: {
  summary: ActivitySummary;
  monthLabel: string;
  unassignedOn: boolean;
  onUnassigned: () => void;
}) {
  const unassignedText = unassignedLabel(summary);
  let unassignedClass =
    'mt-3 flex min-h-11 w-full cursor-pointer items-center justify-between rounded-2xl bg-[var(--bb-surface-2)] px-3 py-3 text-left';
  if (unassignedOn) {
    unassignedClass = `${unassignedClass} ring-1 ring-inset ring-[var(--bb-text)]`;
  }

  return (
    <section className='bb-card px-4 py-4 sm:px-6 sm:py-5'>
      <p className='text-[13.5px] text-[var(--bb-sub)]'>
        Recorded in {monthLabel}.
      </p>
      <dl className='mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3'>
        <Stat
          label='Received'
          value={formatCurrency(summary.received)}
        />
        <Stat
          label='Spent'
          value={formatCurrency(summary.spent)}
        />
        <Stat
          label='Left'
          value={formatCurrency(summary.left)}
        />
        <Stat
          label='Transactions'
          value={String(summary.count)}
        />
      </dl>
      {summary.unassigned > 0 || unassignedOn ? (
        <button
          type='button'
          className={`${unassignedClass} gap-3`}
          data-on={unassignedOn}
          aria-pressed={unassignedOn}
          onClick={onUnassigned}
        >
          <span
            className='min-w-0 truncate text-[14px] font-semibold'
            title={unassignedText}
          >
            {unassignedText}
          </span>
          <span className='text-[13px] text-[var(--bb-sub)]'>
            {unassignedOn ? 'Showing' : 'Show'}
          </span>
        </button>
      ) : (
        <p className='mt-3 rounded-2xl bg-[var(--bb-surface-2)] px-3 py-3 text-[14px] text-[var(--bb-sub)]'>
          Everything is assigned
        </p>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className='min-w-0 rounded-[12px] bg-[var(--bb-surface-2)] px-2.5 py-2.5 sm:px-3'>
      <dt className='text-[11px] tracking-[0.08em] text-[var(--bb-dim)] uppercase'>
        {label}
      </dt>
      <dd className='mt-0.5 truncate text-[15px] font-semibold tracking-[-0.02em] text-[var(--bb-text)] tabular-nums sm:text-[18px]'>
        {value}
      </dd>
    </div>
  );
}

function unassignedLabel(summary: ActivitySummary) {
  const count = summary.unassigned;
  if (count === 0) return 'No unassigned transactions';
  let label = `${count} unassigned`;
  if (count === 1) label = '1 unassigned';
  if (summary.unassignedSpent > 0) {
    label = `${label} · ${formatCurrency(summary.unassignedSpent)}`;
  }
  return label;
}
