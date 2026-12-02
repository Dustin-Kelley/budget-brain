import { PlanSkeleton } from '@/components/skeletons/PlanSkeleton';

export default function PlanLoading() {
  return (
    <div className='flex flex-col gap-5'>
      <PlanSkeleton />
    </div>
  );
}
