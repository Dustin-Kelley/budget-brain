'use client';

import { formatCurrency } from '@/lib/ledger/constants';
import type { ActivitySummary } from '@/lib/budget/transactionList';

export function TransactionSummary({
  summary,
  monthLabel,
  unassignedOn,
  onUnassigned,
  topBar = false,
}: {
  summary: ActivitySummary;
  monthLabel: string;
  unassignedOn: boolean;
  onUnassigned: () => void;
  topBar?: boolean;
}) {
  const unassignedText = unassignedLabel(summary);
  let unassignedClass =
    'mt-3 flex min-h-11 w-full cursor-pointer items-center justify-between rounded-[var(--radius-md)] border border-[var(--bb-line)] bg-[var(--bb-surface-2)] px-3 py-2.5 text-left';
  if (unassignedOn) {
    unassignedClass = `${unassignedClass} ring-1 ring-inset ring-[var(--bb-accent)]`;
  }

  if (topBar) {
    return (
      <div
        className='flex flex-wrap gap-4'
        aria-label={`Transaction summary for ${monthLabel}`}
      >
        <TopStatCard
          label='Received'
          value={formatCurrency(summary.received)}
          tone='var(--bb-good-text)'
        />
        <TopStatCard
          label='Spent'
          value={formatCurrency(summary.spent)}
        />
        <TopStatCard
          label='Left'
          value={formatCurrency(summary.left)}
        />
        <TopStatCard
          label='Transactions'
          value={String(summary.count)}
        />
      </div>
    );
  }

  return (
    <section
      className='bb-card px-4 py-4 sm:px-6 sm:py-5'
      aria-label={`Transaction summary for ${monthLabel}`}
    >
      <dl className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        <Stat
          label='Received'
          value={formatCurrency(summary.received)}
          tone='var(--bb-good-text)'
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
        <p className='mt-3 rounded-[var(--radius-md)] border border-[var(--bb-line)] bg-[var(--bb-surface-2)] px-3 py-2.5 text-[13.5px] text-[var(--bb-sub)]'>
          Everything is assigned
        </p>
      )}
    </section>
  );
}

function TopStatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <section className='bb-top-card min-w-[140px] flex-1 px-5 py-4'>
      <div className='text-[13px] text-[var(--bb-dim)]'>{label}</div>
      <div
        className='text-[26px] font-bold tracking-[-0.03em] tabular-nums'
        style={{ color: tone ?? 'var(--bb-text)' }}
      >
        {value}
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className='min-w-0'>
      <dt className='text-[10px] tracking-[0.1em] text-[var(--bb-dim)] uppercase'>
        {label}
      </dt>
      <dd
        className='mt-1 truncate text-[16px] font-semibold tracking-[-0.02em] tabular-nums sm:text-[18px]'
        style={{ color: tone }}
      >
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
