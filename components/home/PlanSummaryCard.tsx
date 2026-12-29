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
  const budgetHref = withMonth('/plan', budget.monthParam);
  const hasGroups = groups.length > 0;
  const empty = totals.income <= 0.004 && totals.budgeted <= 0.004;
  const zero = isZeroBased(totals.left);
  const overBudget = totals.left < -0.004 && !zero;

  let statusLine: string | null = null;
  let statusColor = 'var(--bb-good-text)';
  if (empty) {
    statusLine = 'Add income, then assign every dollar';
    statusColor = 'var(--bb-sub)';
  } else if (overBudget) {
    statusLine = 'Over budget';
    statusColor = 'var(--bb-bad-text)';
  }

  return (
    <>
      <section className='bb-card bb-card-feature flex flex-col gap-4 px-6 py-6'>
        <div className='flex min-h-8 items-center justify-between gap-3'>
          <h2 className='text-[17px] font-bold tracking-[-0.02em]'>
            {budget.monthLabel} plan
          </h2>
          {statusLine ? (
            <span
              className='text-[13px] font-semibold'
              style={{ color: statusColor }}
            >
              {statusLine}
            </span>
          ) : null}
        </div>

        {hasGroups ? (
          <AllocationChart
            groups={groups}
            income={totals.income}
            unassignedSpent={totals.unassignedSpent}
            leftToBudget={totals.left}
            homeLayout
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

      <div className='flex flex-wrap gap-4'>
        <HomeStat
          label='Income'
          value={formatCurrency(totals.income)}
        />
        <HomeStat
          label='Budgeted'
          value={formatCurrency(totals.budgeted)}
        />
        <HomeStat
          label='Spent'
          value={formatCurrency(totals.spent)}
        />
      </div>
    </>
  );
}

function HomeStat({ label, value }: { label: string; value: string }) {
  return (
    <section className='bb-home-stat'>
      <div className='bb-home-stat-label'>{label}</div>
      <div className='bb-home-stat-value mt-1 text-[var(--bb-text)]'>{value}</div>
    </section>
  );
}