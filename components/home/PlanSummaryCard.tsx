import Link from 'next/link';
import { AllocationChart } from '@/components/home/AllocationChart';
import { formatCurrency } from '@/lib/ledger/constants';
import {
  budgetTotals,
  groupFigures,
  isZeroBased,
} from '@/lib/budget/math';
import { withMonth } from '@/lib/budget/month';
import type { BudgetMonth } from '@/lib/budget/types';
import { MonthProjectionCard } from '@/components/bb/MonthProjectionCard';

export function PlanSummaryCard({ budget }: { budget: BudgetMonth }) {
  const totals = budgetTotals(budget);
  const groups = groupFigures(budget);
  const zero = isZeroBased(totals.left);
  const over = totals.left < 0 && !zero;
  const budgetHref = withMonth('/plan', budget.monthParam);

  let status = `${formatCurrency(totals.left)} left to budget`;
  let statusColor = 'var(--bb-good-text)';
  if (zero && totals.income > 0) {
    status = 'Every dollar has a job';
    statusColor = 'var(--bb-good-text)';
  } else if (over) {
    status = `${formatCurrency(Math.abs(totals.left))} over budget`;
    statusColor = 'var(--bb-bad-text)';
  } else if (totals.income === 0 && totals.budgeted === 0) {
    status = 'Add income, then assign every dollar';
    statusColor = 'var(--bb-sub)';
  }

  const hasGroups = groups.length > 0;

  return (
    <section className='bb-card flex flex-col gap-5 px-4 py-4 sm:px-6 sm:py-[22px]'>
      <div>
        <h2 className='text-[18px] font-semibold tracking-[-0.015em]'>
          {budget.monthLabel}
        </h2>
        <p
          className='mt-0.5 text-[13.5px] text-pretty'
          style={{ color: statusColor }}
        >
          {status}
        </p>
      </div>

      <dl className='grid grid-cols-3 gap-2 sm:gap-3'>
        <Total
          label='Income'
          value={totals.income}
        />
        <Total
          label='Budgeted'
          value={totals.budgeted}
        />
        <Total
          label='Spent'
          value={totals.spent}
        />
      </dl>

      <MonthProjectionCard budget={budget} compact />

      {hasGroups ? (
        <AllocationChart
          groups={groups}
          income={totals.income}
          unassignedSpent={totals.unassignedSpent}
        />
      ) : (
        <p className='text-[13.5px] text-[var(--bb-sub)]'>
          No groups for this month yet.{' '}
          <Link href={budgetHref}>Set up the budget</Link>
          {budget.canCopyPrevious
            ? `, or copy ${budget.previousMonthLabel}`
            : ''}
          .
        </p>
      )}
    </section>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className='min-w-0 rounded-[12px] bg-[var(--bb-surface-2)] px-2.5 py-2.5 sm:px-3'>
      <dt className='text-[11px] tracking-[0.08em] text-[var(--bb-dim)] uppercase'>
        {label}
      </dt>
      <dd
        className='mt-0.5 truncate text-[15px] font-semibold tracking-[-0.02em] tabular-nums sm:text-[18px]'
        title={formatCurrency(value)}
      >
        {formatCurrency(value)}
      </dd>
    </div>
  );
}
