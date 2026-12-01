import { Skeleton } from '@/components/ui/skeleton';

export default function PlanLoading() {
  return (
    <div className='flex flex-col gap-5'>
      <Skeleton className='h-[640px] rounded-2xl' />
    </div>
  );
}
