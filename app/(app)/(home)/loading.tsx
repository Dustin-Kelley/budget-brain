import { Skeleton } from '@/components/ui/skeleton';

export default function HomeLoading() {
  return (
    <div className='flex flex-col gap-[18px]'>
      <Skeleton className='h-[280px] rounded-2xl' />
    </div>
  );
}
