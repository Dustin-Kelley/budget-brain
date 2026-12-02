import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { TransactionsSkeleton } from '@/components/skeletons/TransactionsSkeleton';
import { getBudgetMonth } from '@/app/queries/getBudgetMonth';
import { BudgetTransactionList } from './components/BudgetTransactionList';

type Params = {
  month?: string;
  account?: string;
  track?: string;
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
        <BudgetTransactions
          month={params.month}
          track={params.track}
          accountId={params.account}
        />
      </Suspense>
    </div>
  );
}

async function BudgetTransactions({
  month,
  track,
  accountId,
}: {
  month: string | undefined;
  track: string | undefined;
  accountId: string | undefined;
}) {
  const budget = await getBudgetMonth(month);
  const accountFilter = budget.accountsLinked ? accountId : undefined;
  const scoped = budget.transactions.filter((txn) => {
    if (!accountFilter) return true;
    return txn.accountId === accountFilter;
  });

  return (
    <BudgetTransactionList
      rows={scoped}
      groups={budget.groups}
      accounts={budget.accounts}
      accountsLinked={budget.accountsLinked}
      monthParam={budget.monthParam}
      track={track}
      accountId={accountFilter}
    />
  );
}
