import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getDebtCards } from '@/app/queries/getDebts';
import { DebtsPageBody } from './components/DebtsPageBody';

export default async function DebtsPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  const params = await searchParams;
  const showArchived = params.archived === '1';
  const result = await getDebtCards();

  return (
    <DebtsPageBody
      ready={result.ready}
      cards={result.ready ? result.cards : []}
      showArchived={showArchived}
    />
  );
}