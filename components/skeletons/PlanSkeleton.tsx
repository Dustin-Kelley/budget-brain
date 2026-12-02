import { Skeleton } from '@/components/ui/skeleton';
import { HeadingSkeleton, StatSkeleton } from './parts';

const GROUPS = [
  { rows: ['w-32', 'w-44', 'w-28'] },
  { rows: ['w-36', 'w-24'] },
  { rows: ['w-28', 'w-40', 'w-32'] },
];

/** Heading and body of the budget page. Render inside the page's column. */
export function PlanSkeleton() {
  return (
    <>
      <HeadingSkeleton
        lines={2}
        titleWidth='w-32'
      />
      <div
        aria-hidden
        className='flex flex-col gap-4 md:pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'
      >
        <section className='bb-card flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5'>
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-3.5 w-28 rounded-md' />
            <Skeleton className='h-9 w-44 rounded-md' />
            <Skeleton className='h-3.5 w-64 max-w-full rounded-md' />
          </div>
          <div className='grid grid-cols-3 gap-2 sm:gap-4'>
            <StatSkeleton align='end' />
            <StatSkeleton align='end' />
            <StatSkeleton align='end' />
          </div>
        </section>

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <Skeleton className='h-10 w-full rounded-full md:h-9 md:w-[270px]' />
          <Skeleton className='ml-auto h-10 w-[88px] rounded-full' />
        </div>

        <section className='bb-card px-4 py-4 sm:px-5'>
          <div className='mb-2 flex items-baseline justify-between gap-3'>
            <Skeleton className='h-4 w-16 rounded-md' />
            <Skeleton className='h-3.5 w-24 rounded-md' />
          </div>
          <ul>
            {['w-28', 'w-36'].map((width) => (
              <li
                key={width}
                className='flex min-h-11 items-center gap-3 border-b border-[var(--bb-line-2)] py-2'
              >
                <Skeleton className={`h-4 rounded-md ${width}`} />
                <Skeleton className='ml-auto h-4 w-16 rounded-md' />
              </li>
            ))}
          </ul>
        </section>

        {GROUPS.map((group, groupIndex) => (
          <section
            key={groupIndex}
            className='bb-card px-4 py-4 sm:px-5'
          >
            <div className='flex items-center gap-2 border-b border-[var(--bb-line-2)] pb-2 sm:gap-3'>
              <span className='inline-flex size-6 flex-none items-center justify-center'>
                <Skeleton className='size-3 rounded-full' />
              </span>
              <Skeleton className='h-5 w-28 rounded-md' />
              <Skeleton className='ml-auto h-4 w-16 rounded-md' />
            </div>
            <ul>
              {group.rows.map((width, rowIndex) => (
                <li
                  key={rowIndex}
                  className='relative flex min-h-[3.25rem] items-center gap-3 border-b border-[var(--bb-line-2)] pt-1.5 pb-3 last:border-b-0'
                >
                  <Skeleton className={`h-4 rounded-md ${width}`} />
                  <Skeleton className='ml-auto h-4 w-16 rounded-md' />
                  <Skeleton className='absolute inset-x-0 bottom-1 h-1.5 rounded-full' />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
