import { redirect } from 'next/navigation';

import { loadOnboardingJoinerHint } from '@/app/(app)/onboarding/actions';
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

  const { joiningMember } = await loadOnboardingJoinerHint();
  const setupSkipped = connectOnly || joiningMember;

  return (
    <div className='bb-safe-bottom px-4 py-8 sm:px-6'>
      <OnboardingWizard
        initialStep={setupSkipped ? 'connect' : undefined}
        connectOnly={setupSkipped}
      />
    </div>
  );
}