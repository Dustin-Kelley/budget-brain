import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getBudgetMonth } from '@/app/queries/getBudgetMonth';
import { readTransactionListQuery } from '@/lib/budget/transactionList';
import { TransactionsSkeleton } from '@/components/skeletons/TransactionsSkeleton';
import { BudgetTransactionList } from './components/BudgetTransactionList';

type Params = {
  month?: string;
  account?: string;
  track?: string;
  q?: string;
  kind?: string;
  group?: string;
  item?: string;
  sort?: string;
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const { currentUser } = await getCurrentUser();

  if (!currentUser) redirect('/welcome');

  return (
    <div className='flex flex-col gap-[18px] md:pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'>
      <Suspense
        key={`${params.month ?? ''}:${params.account ?? ''}`}
        fallback={<TransactionsSkeleton />}
      >
        <BudgetTransactions params={params} />
      </Suspense>
    </div>
  );
}

async function BudgetTransactions({ params }: { params: Params }) {
  // Filed under the budget month (household, year, month), never by calendar date.
  const budget = await getBudgetMonth(params.month);
  const initialQuery = readTransactionListQuery(params);
  if (!budget.accountsLinked) initialQuery.accountId = undefined;

  return (
    <BudgetTransactionList
      budget={budget}
      initialQuery={initialQuery}
    />
  );
}
