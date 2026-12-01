import { Skeleton } from '@/components/ui/skeleton';

export default function SettingsLoading() {
  return (
    <div className='flex max-w-[820px] flex-col gap-[30px]'>
      <div className='flex flex-col gap-2'>
        <Skeleton className='h-4 w-24 rounded-md' />
        <Skeleton className='h-9 w-48 rounded-md' />
        <Skeleton className='h-4 w-full max-w-md rounded-md' />
      </div>
      <Skeleton className='h-40 rounded-2xl' />
      <Skeleton className='h-32 rounded-2xl' />
      <Skeleton className='h-40 rounded-2xl' />
      <Skeleton className='h-40 rounded-2xl' />
    </div>
  );
}
