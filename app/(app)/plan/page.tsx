import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getBudgetMonth } from '@/app/queries/getBudgetMonth';
import { getDebtOptions } from '@/app/queries/getDebts';
import { PlanSkeleton } from '@/components/skeletons/PlanSkeleton';
import { AppPageHeader } from '@/components/shell/AppPageHeader';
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
    <div className='bb-page-plan flex flex-col gap-4'>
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
      <AppPageHeader title='Budget' />
      <BudgetScreen
        budget={budget}
        debts={debts}
      />
    </>
  );
}
