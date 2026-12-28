import { redirect } from 'next/navigation';

import { getAccounts } from '@/app/queries/getAccounts';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getSpendCategories } from '@/app/queries/getSpendCategories';
import { CsvImportWizard } from './CsvImportWizard';

export default async function TransactionsImportPage() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/welcome');

  const [{ accounts }, { categories }] = await Promise.all([
    getAccounts(),
    getSpendCategories(),
  ]);

  return (
    <div className='mx-auto flex w-full max-w-[840px] flex-col gap-5 pb-10 md:pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'>
      <div>
        <span className='bb-kicker'>Transactions</span>
        <h1 className='bb-title mt-1.5'>Import CSV</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          Bring over bank exports, YNAB registers, Monarch, Mint, Chase, or spreadsheet files.
          Rows land in your ledger for the account you pick. Undo the whole batch from Activity.
        </p>
      </div>
      <CsvImportWizard
        accounts={accounts.map((a) => ({
          id: a.id,
          name: a.name,
          institution: a.institution,
        }))}
        spendCategories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}