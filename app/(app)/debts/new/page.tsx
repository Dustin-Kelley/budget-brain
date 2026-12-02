import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { EMPTY_DEBT_DRAFT } from '@/lib/debts/input';
import { DebtForm } from '../components/DebtForm';

export default async function NewDebtPage() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  return (
    <div className='mx-auto w-full max-w-xl'>
      <DebtForm
        mode='create'
        initial={EMPTY_DEBT_DRAFT}
      />
    </div>
  );
}
