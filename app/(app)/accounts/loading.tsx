import { AccountsSkeleton } from '@/components/skeletons/AccountsSkeleton';

export default function AccountsLoading() {
  return (
    <div className='flex flex-col gap-5'>
      <AccountsSkeleton />
    </div>
  );
}
