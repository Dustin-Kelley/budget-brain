import { Skeleton } from '@/components/ui/skeleton';
import { HeadingSkeleton, StatSkeleton } from './parts';

/** Heading, account cards, and the add form. Render inside the page's column. */
export function AccountsSkeleton() {
  return (
    <>
      <div className='flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end'>
        <HeadingSkeleton
          lines={1}
          titleWidth='w-36'
        />
        <Skeleton className='h-10 w-[148px] rounded-full' />
      </div>

      <div
        aria-hidden
        className='grid grid-cols-1 gap-4 lg:grid-cols-2'
      >
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className='bb-card flex min-w-0 flex-col gap-[18px] p-4 sm:p-6'
          >
            <div className='flex items-start gap-3'>
              <Skeleton className='size-11 flex-none rounded-xl' />
              <div className='flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5'>
                <Skeleton className='h-4 w-32 rounded-md' />
                <Skeleton className='h-3 w-40 rounded-md' />
              </div>
              <Skeleton className='h-6 w-24 rounded-md' />
            </div>

            <div className='grid grid-cols-3 gap-2'>
              <StatSkeleton />
              <StatSkeleton />
              <StatSkeleton />
            </div>

            <div className='flex flex-col gap-2'>
              <Skeleton className='h-3.5 w-full rounded-md' />
              <Skeleton className='h-3.5 w-5/6 rounded-md' />
            </div>

            <div className='flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-end'>
              <Skeleton className='h-10 w-full rounded-full sm:w-40' />
              <Skeleton className='h-10 w-full rounded-full sm:w-36 md:h-9' />
              <Skeleton className='h-10 w-full rounded-full sm:w-16' />
            </div>
          </div>
        ))}
      </div>

      <div
        aria-hidden
        className='bb-card flex flex-col gap-4 px-4 py-5 sm:px-6 sm:py-[22px]'
      >
        <Skeleton className='h-3 w-28 rounded-md' />
        <div className='grid gap-4 sm:grid-cols-2'>
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className='flex flex-col gap-1.5'
            >
              <Skeleton className='h-3 w-20 rounded-md' />
              <Skeleton className='h-11 w-full rounded-full md:h-9' />
            </div>
          ))}
          <div className='flex items-end'>
            <Skeleton className='h-10 w-32 rounded-full' />
          </div>
        </div>
      </div>
    </>
  );
}
