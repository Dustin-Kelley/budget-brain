import { ConnectAgentCard } from '@/components/home/ConnectAgentCard';
import { PlanSummaryCard } from '@/components/home/PlanSummaryCard';
import { MonthProjectionCard } from '@/components/bb/MonthProjectionCard';
import type { BudgetMonth } from '@/lib/budget/types';
import Link from 'next/link';

export function HomeView({
  budget,
  showConnectCard,
}: {
  budget: BudgetMonth;
  showConnectCard?: boolean;
}) {
  return (
    <div className='flex flex-col gap-[18px]'>
      {showConnectCard ? <ConnectAgentCard /> : null}
      <PlanSummaryCard budget={budget} />
      <MonthProjectionCard budget={budget} />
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
