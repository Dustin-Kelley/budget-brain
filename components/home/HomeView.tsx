import { ConnectAgentCard } from '@/components/home/ConnectAgentCard';
import { HomeEmptyState } from '@/components/home/HomeEmptyState';
import { KeepAnEyeOnSection } from '@/components/home/KeepAnEyeOnSection';
import { PlanSummaryCard } from '@/components/home/PlanSummaryCard';
import { MonthProjectionCard } from '@/components/bb/MonthProjectionCard';
import { budgetTotals } from '@/lib/budget/math';
import type { BudgetMonth } from '@/lib/budget/types';
import Link from 'next/link';

export function HomeView({
  budget,
  showConnectCard,
}: {
  budget: BudgetMonth;
  showConnectCard?: boolean;
}) {
  const totals = budgetTotals(budget);
  const homeEmpty =
    totals.income <= 0.004 && totals.budgeted <= 0.004;

  if (homeEmpty) {
    return (
      <div className='flex flex-col gap-[18px]'>
        {showConnectCard ? <ConnectAgentCard /> : null}
        <HomeEmptyState monthParam={budget.monthParam} />
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-[18px]'>
      {showConnectCard ? <ConnectAgentCard /> : null}
      <PlanSummaryCard budget={budget} />
      <MonthProjectionCard budget={budget} />
      <KeepAnEyeOnSection budget={budget} />
      <div className='flex justify-end'>
        <Link
          href='/activity'
          className='text-[13px] text-[var(--bb-sub)] underline decoration-[var(--bb-line)] underline-offset-2 hover:text-[var(--bb-text)]'
        >
          View activity
        </Link>
      </div>
    </div>
  );
}