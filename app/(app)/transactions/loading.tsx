import { Skeleton } from '@/components/ui/skeleton';

export default function TransactionsLoading() {
  return (
    <div className='flex flex-col gap-[18px] pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'>
      <Skeleton className='h-[600px] rounded-2xl' />
    </div>
  );
}
