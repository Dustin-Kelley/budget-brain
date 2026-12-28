import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getBudgetMonth } from '@/app/queries/getBudgetMonth';
import { getDebtOptions } from '@/app/queries/getDebts';
import { PlanSkeleton } from '@/components/skeletons/PlanSkeleton';
import { BudgetScreen } from './components/BudgetScreen';

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const { currentUser } = await getCurrentUser();

  if (!currentUser) redirect('/welcome');

  return (
    <div className='flex flex-col gap-5'>
      <Suspense
        key={month ?? 'current'}
        fallback={<PlanSkeleton />}
      >
        <BudgetBody month={month} />
      </Suspense>
    </div>
  );
}

async function BudgetBody({ month }: { month: string | undefined }) {
  const [budget, debts] = await Promise.all([
    getBudgetMonth(month),
    getDebtOptions(),
  ]);

  return (
    <>
      <div className='flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between'>
        <div>
          <h1 className='bb-title'>Budget</h1>
          <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
            Plan {budget.monthLabel} — income, envelopes, and spending. Edit here
            or through your connected agent.
          </p>
        </div>
      </div>
      <BudgetScreen
        budget={budget}
        debts={debts}
      />
    </>
  );
}
