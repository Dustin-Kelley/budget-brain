import { Skeleton } from '@/components/ui/skeleton';

export default function DebtsLoading() {
  return (
    <div className='flex flex-col gap-5'>
      <div className='flex items-end justify-between gap-4'>
        <div className='flex flex-col gap-2'>
          <Skeleton className='h-8 w-28 rounded-md' />
          <Skeleton className='h-4 w-64 rounded-md' />
        </div>
        <Skeleton className='h-10 w-32 rounded-full' />
      </div>
      <Skeleton className='h-44 w-full rounded-2xl' />
    </div>
  );
}
