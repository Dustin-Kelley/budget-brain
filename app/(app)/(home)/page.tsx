import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getBudgetMonth } from '@/app/queries/getBudgetMonth';
import { HomeSkeleton } from '@/components/skeletons/HomeSkeleton';
import { HomeView } from '@/components/home/HomeView';
import { AppPageHeader } from '@/components/shell/AppPageHeader';
import { shouldShowConnectAgentCard } from '@/lib/onboarding/showConnectCard';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const { currentUser } = await getCurrentUser();

  if (!currentUser) redirect('/welcome');

  return (
    <Suspense
      key={month ?? 'current'}
      fallback={<HomeSkeleton />}
    >
      <HomeBody month={month} />
    </Suspense>
  );
}

async function HomeBody({ month }: { month: string | undefined }) {
  const [{ currentUser }, budget] = await Promise.all([
    getCurrentUser(),
    getBudgetMonth(month, 'summary'),
  ]);
  const showConnectCard =
    currentUser?.household_id &&
    (await shouldShowConnectAgentCard(currentUser.household_id));

  return (
    <>
      <AppPageHeader title='Home' />
      <HomeView
        budget={budget}
        showConnectCard={Boolean(showConnectCard)}
      />
    </>
  );
}
