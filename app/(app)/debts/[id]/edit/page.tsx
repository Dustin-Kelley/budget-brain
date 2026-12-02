import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getDebtDetail } from '@/app/queries/getDebts';
import { DebtForm } from '../../components/DebtForm';

export default async function EditDebtPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  const { id } = await params;
  const result = await getDebtDetail(id);
  if (result.status !== 'ok') notFound();

  return (
    <div className='mx-auto w-full max-w-xl'>
      <DebtForm
        mode='edit'
        debtId={id}
        initial={result.detail.draft}
      />
    </div>
  );
}
