import { Skeleton } from '@/components/ui/skeleton';
import { HeadingSkeleton } from './parts';

const DAYS = [
  { label: 'w-28', rows: ['w-40', 'w-32', 'w-44'] },
  { label: 'w-24', rows: ['w-36', 'w-28'] },
];

/** Summary, filters, and the day-grouped list. Render inside the page's column. */
export function TransactionsSkeleton() {
  return (
    <>
      <HeadingSkeleton
        lines={1}
        titleWidth='w-48'
      />

      <div
        aria-hidden
        className='bb-card px-4 py-4 sm:px-6'
      >
        <Skeleton className='h-4 w-56 rounded-md' />
        <div className='mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4'>
          {['Received', 'Spent', 'Left', 'Count'].map((label) => (
            <div
              key={label}
              className='rounded-[12px] bg-[var(--bb-surface-2)] px-2.5 py-2.5'
            >
              <Skeleton className='h-3 w-14 rounded-md' />
              <Skeleton className='mt-2 h-5 w-16 rounded-md' />
            </div>
          ))}
        </div>
        <Skeleton className='mt-3 h-11 w-full rounded-2xl' />
      </div>

      <Skeleton
        aria-hidden
        className='h-11 w-full rounded-full'
      />
      <div className='flex gap-2'>
        <Skeleton className='h-10 w-28 rounded-full' />
        <Skeleton className='h-10 w-24 rounded-full' />
        <Skeleton className='h-10 w-24 rounded-full' />
      </div>

      <div
        aria-hidden
        className='bb-card px-4 pt-2 pb-4 sm:px-6'
      >
        {DAYS.map((day, dayIndex) => (
          <div key={dayIndex}>
            <div className='pt-4 pb-2'>
              <Skeleton className={`h-3 rounded-md ${day.label}`} />
            </div>
            {day.rows.map((width, rowIndex) => (
              <div
                key={rowIndex}
                className='bb-row'
              >
                <span className='flex min-w-0 flex-1 flex-col gap-1.5'>
                  <Skeleton className={`h-4 rounded-md ${width}`} />
                  <Skeleton className='h-3 w-24 rounded-md' />
                </span>
                <Skeleton className='h-4 w-16 rounded-md' />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
