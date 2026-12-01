import { Skeleton } from '@/components/ui/skeleton';

export default function AccountsLoading() {
  return (
    <div className='flex flex-col gap-5'>
      <Skeleton className='h-[520px] rounded-2xl' />
    </div>
  );
}
