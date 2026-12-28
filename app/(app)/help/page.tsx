import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { HelpCenter } from '@/components/help/HelpCenter';

export default async function HelpPage() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  return <HelpCenter />;
}
