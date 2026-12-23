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
    <section className='bb-card flex flex-col gap-5 px-4 py-4 sm:px-6 sm:py-5'>
      <div>
        <h2 className='text-[17px] font-semibold tracking-[-0.02em]'>
          {budget.monthLabel}
        </h2>
        <p
          className='mt-1 text-[13px] font-medium text-pretty'
          style={{ color: statusColor }}
        >
          {status}
        </p>
      </div>

      <dl className='grid grid-cols-3 gap-3 border-y border-[var(--bb-line-2)] py-3'>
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
    <div className='min-w-0'>
      <dt className='text-[10px] tracking-[0.1em] text-[var(--bb-dim)] uppercase'>
        {label}
      </dt>
      <dd
        className='mt-1 truncate text-[15px] font-semibold tracking-[-0.02em] tabular-nums sm:text-[17px]'
        title={formatCurrency(value)}
      >
        {formatCurrency(value)}
      </dd>
    </div>
  );
}
