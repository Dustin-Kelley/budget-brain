'use client';

import { formatCurrency } from '@/lib/ledger/constants';
import type { GroupFigure } from '@/lib/budget/math';
import { cn } from '@/lib/utils';

type BudgetMeterPillProps = {
  income: number;
  budgeted: number;
  spent: number;
  left: number;
  zero: boolean;
  groups: GroupFigure[];
  onAssign?: () => void;
  className?: string;
};

/**
 * Slim budget header from the Linear-style mockups: ring, status copy,
 * optional Assign, and a multi-segment assigned bar.
 */
export function BudgetMeterPill({
  income,
  budgeted,
  spent,
  left,
  zero,
  groups,
  onAssign,
  className,
}: BudgetMeterPillProps) {
  const over = left < -0.004 && !zero;
  const empty = income <= 0.004 && budgeted <= 0.004;

  let statusTitle = 'Left to budget';
  let detail: string | null = 'Add income, then assign every dollar';
  let tone = 'var(--bb-good-text)';
  if (empty) {
    tone = 'var(--bb-sub)';
  } else if (zero) {
    statusTitle = 'Every dollar has a job';
    detail = 'Income and planned spending match.';
    tone = 'var(--bb-good-text)';
  } else if (over) {
    statusTitle = 'Over budget';
    detail = `${formatCurrency(Math.abs(left))} over assigned`;
    tone = 'var(--bb-bad-text)';
  } else {
    detail = null;
  }

  let assignRatio = 0;
  if (over) {
    assignRatio = 1;
  } else if (income > 0.004) {
    assignRatio = Math.min(1, budgeted / income);
  }
  let ringColor = 'var(--bb-good)';
  if (over) ringColor = 'var(--bb-bad)';
  if (empty) ringColor = 'var(--bb-dim)';

  const showAssign = Boolean(onAssign) && !zero && !over && left > 0.004;

  return (
    <section
      data-testid='budget-meter'
      className={cn(
        'bb-card flex flex-col gap-3 px-3 py-3 sm:px-4 sm:py-3.5',
        className,
      )}
      aria-live='polite'
    >
      <div className='flex items-center gap-3'>
        <ProgressRing
          ratio={assignRatio}
          color={ringColor}
        />
        <div className='min-w-0 flex-1'>
          <p
            className='text-[12px] font-medium'
            style={{ color: tone }}
          >
            {statusTitle}
          </p>
          <p className='truncate text-[15px] font-semibold tracking-[-0.02em] tabular-nums'>
            {empty ? '—' : zero ? formatCurrency(0) : formatCurrency(Math.abs(left))}
          </p>
          {detail ? (
            <p className='truncate text-[12.5px] text-[var(--bb-sub)] tabular-nums'>
              {detail}
            </p>
          ) : null}
        </div>
        {showAssign ? (
          <button
            type='button'
            className='bb-solid shrink-0 px-3.5 py-2 text-[13px]'
            onClick={onAssign}
          >
            Assign
          </button>
        ) : null}
      </div>

      {income > 0.004 && groups.length > 0 ? (
        <AssignedBar
          income={income}
          groups={groups}
          unassigned={Math.max(0, left)}
        />
      ) : null}

      {!empty ? (
        <footer className='flex items-center justify-between gap-3 text-[12px] text-[var(--bb-sub)] tabular-nums'>
          <span>
            {formatCurrency(budgeted)} of {formatCurrency(income)} assigned
          </span>
          <span>{formatCurrency(spent)} spent</span>
        </footer>
      ) : null}
    </section>
  );
}

function ProgressRing({ ratio, color }: { ratio: number; color: string }) {
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);

  return (
    <svg
      width={44}
      height={44}
      viewBox='0 0 44 44'
      className='shrink-0'
      aria-hidden
    >
      <circle
        cx={22}
        cy={22}
        r={radius}
        fill='none'
        stroke='var(--bb-track)'
        strokeWidth={3}
      />
      <circle
        cx={22}
        cy={22}
        r={radius}
        fill='none'
        stroke={color}
        strokeWidth={3}
        strokeLinecap='round'
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform='rotate(-90 22 22)'
      />
    </svg>
  );
}

function AssignedBar({
  income,
  groups,
  unassigned,
}: {
  income: number;
  groups: GroupFigure[];
  unassigned: number;
}) {
  const segments: { color: string; width: number }[] = [];
  for (const group of groups) {
    if (group.planned <= 0.004) continue;
    segments.push({
      color: group.color,
      width: (group.planned / income) * 100,
    });
  }
  if (unassigned > 0.004) {
    segments.push({
      color: 'var(--bb-track)',
      width: (unassigned / income) * 100,
    });
  }

  return (
    <div
      className='flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bb-track)]'
      role='presentation'
    >
      {segments.map((segment, index) => (
        <div
          key={index}
          className='h-full'
          style={{
            width: `${segment.width}%`,
            background: segment.color,
          }}
        />
      ))}
    </div>
  );
}