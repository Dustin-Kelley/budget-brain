import { Skeleton } from '@/components/ui/skeleton';
import { HeadingSkeleton } from './parts';

const DAYS = [
  { label: 'w-28', rows: ['w-40', 'w-32', 'w-44'] },
  { label: 'w-24', rows: ['w-36', 'w-28'] },
];

/** Heading, filter row, and the day-grouped list. Render inside the page's column. */
export function TransactionsSkeleton() {
  return (
    <>
      <HeadingSkeleton
        lines={1}
        titleWidth='w-48'
      />

      <Skeleton
        aria-hidden
        className='h-10 w-[210px] rounded-full md:h-9'
      />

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
