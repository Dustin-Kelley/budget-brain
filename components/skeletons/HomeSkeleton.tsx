import { Skeleton } from '@/components/ui/skeleton';

const ROW_NAME_WIDTHS = ['w-20', 'w-24', 'w-28', 'w-16', 'w-24'];

export function HomeSkeleton() {
  return (
    <section
      aria-hidden
      className='bb-card flex flex-col gap-5 px-4 py-4 sm:px-6 sm:py-[22px]'
    >
      <div className='flex flex-col gap-2'>
        <Skeleton className='h-5 w-36 rounded-md' />
        <Skeleton className='h-3.5 w-48 rounded-md' />
      </div>

      <div className='grid grid-cols-3 gap-2 sm:gap-3'>
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton
            key={index}
            className='h-[62px] rounded-[12px]'
          />
        ))}
      </div>

      <div className='flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10'>
        <div className='relative mx-auto aspect-square w-full max-w-[250px] flex-none lg:mx-0'>
          <Skeleton className='size-full rounded-full' />
          <div className='absolute inset-[13%] rounded-full bg-[var(--bb-surface)]' />
        </div>

        <div className='flex min-w-0 flex-1 flex-col gap-3'>
          <Skeleton className='h-10 w-full rounded-full md:h-9' />
          <ul className='flex flex-col'>
            {ROW_NAME_WIDTHS.map((width, index) => (
              <li
                key={index}
                className='flex items-center justify-between gap-3 border-b border-[var(--bb-line-2)] py-3 last:border-b-0'
              >
                <span className='flex items-center gap-2.5'>
                  <Skeleton className='size-2.5 rounded-full' />
                  <Skeleton className={`h-4 rounded-md ${width}`} />
                </span>
                <span className='flex items-center gap-2'>
                  <Skeleton className='h-4 w-20 rounded-md' />
                  <Skeleton className='h-4 w-11 rounded-md' />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
