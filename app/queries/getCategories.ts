import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from './getCurrentUser';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { orderCategories } from '@/lib/budget/categoryOrder';
import { isMissingCategorySortOrder } from '@/lib/budget/schema';
import { categoriesHaveSortOrder } from '@/app/queries/categoryOrder';

export const getCategories = cache(async ({ date }: { date: string | undefined }) => {
  const supabase = await createClient();
  const { currentUser } = await getCurrentUser();

  if (!currentUser) {
    redirect('/welcome');
  }

  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(date);
  const hasSort = await categoriesHaveSortOrder();

  const read = (useSort: boolean) => {
    const query = supabase
      .from('categories')
      .select('*, line_items(*)')
      .eq('household_id', currentUser.household_id)
      .eq('year', yearNumber)
      .eq('month', monthNumber);
    return orderCategories(query, useSort);
  };

  let result = await read(hasSort);
  if (result.error && hasSort && isMissingCategorySortOrder(result.error)) {
    result = await read(false);
  }

  if (result.error) {
    console.error(result.error);
  }

  return { categories: result.data, error: result.error };
});
