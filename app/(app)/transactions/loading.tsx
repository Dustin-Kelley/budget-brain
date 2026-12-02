import { TransactionsSkeleton } from '@/components/skeletons/TransactionsSkeleton';

export default function TransactionsLoading() {
  return (
    <div className='flex flex-col gap-[18px] md:pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'>
      <TransactionsSkeleton />
    </div>
  );
}
