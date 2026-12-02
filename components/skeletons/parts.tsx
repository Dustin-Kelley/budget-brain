import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Page title plus one or more subtitle lines, like the real page headers. */
export function HeadingSkeleton({
  kicker = false,
  lines = 1,
  titleWidth = 'w-40',
}: {
  kicker?: boolean;
  lines?: number;
  titleWidth?: string;
}) {
  return (
    <div className='flex flex-col'>
      {kicker && <Skeleton className='h-3 w-16 rounded-md' />}
      <Skeleton
        className={cn('h-8 rounded-md', kicker && 'mt-2', titleWidth)}
      />
      <div className='mt-2.5 flex flex-col gap-1.5'>
        {Array.from({ length: lines }, (_, index) => {
          const last = index === lines - 1 && lines > 1;
          return (
            <Skeleton
              key={index}
              className={cn(
                'h-3.5 max-w-lg rounded-md',
                last ? 'w-2/3' : 'w-full',
              )}
            />
          );
        })}
      </div>
    </div>
  );
}

/** A label above a value, used by the stat boxes. */
export function StatSkeleton({ align = 'start' }: { align?: 'start' | 'end' }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1.5',
        align === 'end' && 'sm:items-end',
      )}
    >
      <Skeleton className='h-2.5 w-12 rounded-md' />
      <Skeleton className='h-4 w-20 rounded-md' />
    </div>
  );
}
