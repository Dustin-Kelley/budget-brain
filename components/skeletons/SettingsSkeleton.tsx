import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { HeadingSkeleton } from './parts';

function OptionSkeleton() {
  return (
    <div className='bb-opt cursor-default'>
      <Skeleton className='h-[74px] rounded-xl' />
      <div className='flex items-start gap-2.5'>
        <Skeleton className='mt-0.5 size-[15px] flex-none rounded-full' />
        <div className='flex flex-col gap-1.5'>
          <Skeleton className='h-3.5 w-20 rounded-md' />
          <Skeleton className='h-3 w-32 rounded-md' />
        </div>
      </div>
    </div>
  );
}

function SectionLabel() {
  return <Skeleton className='mb-3 h-3 w-24 rounded-md' />;
}

/** The accounts list card under "Connections". */
export function ConnectionsSkeleton() {
  return (
    <div
      aria-hidden
      className='bb-card px-4 pt-2 pb-4 sm:px-[22px]'
    >
      {Array.from({ length: 2 }, (_, index) => (
        <div
          key={index}
          className='bb-row'
        >
          <Skeleton className='size-[19px] flex-none rounded-md' />
          <Skeleton className='h-4 w-44 rounded-md' />
          <Skeleton className='ml-auto h-4 w-16 rounded-md' />
        </div>
      ))}
      <div className='pt-4'>
        <Skeleton className='h-10 w-40 rounded-full' />
      </div>
    </div>
  );
}

/** The household members card. */
export function HouseholdSkeleton() {
  return (
    <div
      aria-hidden
      className='flex flex-col gap-6 rounded-card border border-border-card bg-card py-6 shadow-card'
    >
      <div className='flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6'>
        <div className='flex flex-col gap-2'>
          <Skeleton className='h-4 w-40 rounded-md' />
          <Skeleton className='h-3.5 w-56 max-w-full rounded-md' />
        </div>
        <Skeleton className='h-10 w-full rounded-full sm:w-36 md:h-9' />
      </div>
      <div className='px-4 sm:px-6'>
        <div className='flex items-center gap-3 rounded-lg border p-4'>
          <Skeleton className='size-10 flex-none rounded-full' />
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-4 w-32 rounded-md' />
            <Skeleton className='h-3 w-44 rounded-md' />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The profile form card. */
export function ProfileSkeleton() {
  return (
    <div
      aria-hidden
      className='flex flex-col gap-6 rounded-card border border-border-card bg-card py-6 shadow-card'
    >
      <div className='flex flex-col gap-2 px-4 sm:px-6'>
        <Skeleton className='h-4 w-44 rounded-md' />
        <Skeleton className='h-3.5 w-64 max-w-full rounded-md' />
      </div>
      <div className='flex flex-col gap-4 px-4 sm:px-6'>
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className='flex flex-col gap-2'
          >
            <Skeleton className='h-3.5 w-20 rounded-md' />
            <Skeleton className='h-11 w-full rounded-full md:h-9' />
          </div>
        ))}
        <Skeleton className='mt-2 h-10 w-32 rounded-full md:h-9' />
      </div>
    </div>
  );
}

/** The whole settings page, for the route-level loading state. */
export function SettingsSkeleton() {
  return (
    <div
      aria-hidden
      className='flex max-w-[820px] flex-col gap-[30px]'
    >
      <HeadingSkeleton
        kicker
        lines={2}
        titleWidth='w-44'
      />

      <section>
        <SectionLabel />
        <div className='grid gap-3.5 sm:grid-cols-3'>
          <OptionSkeleton />
          <OptionSkeleton />
          <OptionSkeleton />
        </div>
      </section>

      <section>
        <SectionLabel />
        <div className='grid grid-cols-2 gap-3.5 lg:grid-cols-3'>
          <OptionSkeleton />
          <OptionSkeleton />
          <OptionSkeleton />
          <OptionSkeleton />
        </div>
      </section>

      <section>
        <SectionLabel />
        <div className='grid max-w-[560px] gap-3.5 sm:grid-cols-2'>
          <OptionSkeleton />
          <OptionSkeleton />
        </div>
      </section>

      <section>
        <SectionLabel />
        <ConnectionsSkeleton />
      </section>

      <section>
        <SectionLabel />
        <div className='bb-card px-4 py-2 sm:px-[22px]'>
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className={cn('bb-row', index === 2 && 'bb-row-last')}
            >
              <Skeleton className='h-4 w-40 rounded-md' />
              <Skeleton className='ml-auto h-4 w-28 rounded-md' />
            </div>
          ))}
        </div>
      </section>

      <section className='flex flex-col gap-4'>
        <Skeleton className='h-3 w-32 rounded-md' />
        <HouseholdSkeleton />
        <ProfileSkeleton />
      </section>

      <section>
        <SectionLabel />
        <div className='bb-card flex flex-col gap-3 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-6 sm:py-5'>
          <Skeleton className='h-3.5 w-full max-w-sm rounded-md sm:flex-1' />
          <Skeleton className='h-10 w-32 rounded-full' />
          <Skeleton className='h-10 w-24 rounded-full' />
        </div>
      </section>
    </div>
  );
}
