import { PlanSummaryCard } from '@/components/home/PlanSummaryCard';
import { MonthProjectionCard } from '@/components/bb/MonthProjectionCard';
import type { BudgetMonth } from '@/lib/budget/types';

export function HomeView({ budget }: { budget: BudgetMonth }) {
  return (
    <div className='flex flex-col gap-[18px]'>
      <PlanSummaryCard budget={budget} />
      <MonthProjectionCard budget={budget} />
    </div>
  );
}
