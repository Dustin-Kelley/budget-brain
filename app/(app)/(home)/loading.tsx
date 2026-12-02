import { HomeSkeleton } from '@/components/skeletons/HomeSkeleton';

export default function HomeLoading() {
  return (
    <div className='flex flex-col gap-[18px]'>
      <HomeSkeleton />
    </div>
  );
}
