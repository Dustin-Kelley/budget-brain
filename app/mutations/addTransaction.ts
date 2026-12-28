'use server';

import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '../queries/getCurrentUser';
import { redirect } from 'next/navigation';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { logUserActivity } from '@/lib/activity/logUserActivity';
import { txnSnapshot } from '@/lib/activity/snapshots';
import { toMonthParam } from '@/lib/budget/month';

export const addTransaction = async ({
  amount,
  description,
  lineItemId,
  dateOfTransaction,
  dateOfInput
}: {
  amount: number;
  description: string | undefined;
  lineItemId: string;
  dateOfTransaction: string;
  dateOfInput: string | undefined;
}) => {
  const supabase = await createClient();

  const { currentUser } = await getCurrentUser();

  if (!currentUser) {
    redirect('/welcome');
  }

  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(dateOfInput);

  const { data: inserted, error } = await supabase
    .from('transactions')
    .insert({
      amount,
      description,
      date: dateOfTransaction,
      line_item_id: lineItemId,
      year: yearNumber,
      month: monthNumber,
      household_id: currentUser.household_id,
      created_by: currentUser.id,
    })
    .select('id, amount, date, description, line_item_id, type, month, year, updated_at')
    .single();

  if (error) {
    console.error(error);
    return { error };
  }

  if (inserted) {
    await logUserActivity({
      action: 'create',
      entityType: 'transaction',
      entityId: inserted.id,
      monthParam: toMonthParam(monthNumber, yearNumber),
      summary: `Added transaction ${description?.trim() || 'expense'}`,
      afterSnapshot: txnSnapshot({
        ...inserted,
        month: monthNumber,
        year: yearNumber,
        type: inserted.type ?? 'expense',
      }),
      entityUpdatedAt: inserted.updated_at,
    });
  }

  revalidateBudgetViews();
  return { error };
};
