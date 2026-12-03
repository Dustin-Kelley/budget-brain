'use server';

import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '../queries/getCurrentUser';
import { redirect } from 'next/navigation';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';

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

  const { error } = await supabase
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

  if (error) {
    console.error(error);
    return { error };
  }

  revalidateBudgetViews();
  return { error };
};
