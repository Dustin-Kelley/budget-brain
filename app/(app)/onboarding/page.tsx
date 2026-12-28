import { redirect } from 'next/navigation';

import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { needsOnboarding } from '@/lib/onboarding/needsOnboarding';
import { getCurrentUser } from '@/app/queries/getCurrentUser';

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');
  const connectOnly = mode === 'connect';
  if (!needsOnboarding(currentUser) && !connectOnly) redirect('/');

  return (
    <div className='bb-safe-bottom px-4 py-8 sm:px-6'>
      <OnboardingWizard initialStep={connectOnly ? 'connect' : undefined} connectOnly={connectOnly} />
    </div>
  );
}