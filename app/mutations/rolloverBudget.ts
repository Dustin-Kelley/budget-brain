'use server';

import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { redirect } from 'next/navigation';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { insertCategory } from '@/lib/budget/writeCategory';
import { resolveCategoryColorKey } from '@/lib/category-colors';
import { orderCategories } from '@/lib/budget/categoryOrder';
import { categoriesHaveSortOrder } from '@/app/queries/categoryOrder';
import { isMissingCategorySortOrder } from '@/lib/budget/schema';

type RolloverResult =
  | { success: true }
  | { success?: undefined; error: { message?: string } | null };

export const rolloverBudget = async ({
  fromDate,
  toDate,
}: {
  fromDate: string;
  toDate: string;
}): Promise<RolloverResult> => {
  const supabase = await createClient();
  const { currentUser } = await getCurrentUser();

  if (!currentUser) {
    redirect('/welcome');
  }

  let touchedDestinationMonth = false;

  try {
    const { monthNumber: fromMonth, yearNumber: fromYear } =
      getMonthAndYearNumberFromDate(fromDate);
    const { monthNumber: toMonth, yearNumber: toYear } =
      getMonthAndYearNumberFromDate(toDate);

    let hasSort = await categoriesHaveSortOrder();
    const readPrevious = (useSort: boolean) =>
      orderCategories(
        supabase
          .from('categories')
          .select('*, line_items(*)')
          .eq('household_id', currentUser.household_id)
          .eq('month', fromMonth)
          .eq('year', fromYear),
        useSort,
      );
    let { data: prevCategories, error: prevCatError } =
      await readPrevious(hasSort);
    if (prevCatError && hasSort && isMissingCategorySortOrder(prevCatError)) {
      hasSort = false;
      const fallback = await readPrevious(false);
      prevCategories = fallback.data;
      prevCatError = fallback.error;
    }

    if (prevCatError) {
      return { error: prevCatError };
    }

    touchedDestinationMonth = true;

    const { error: delCatError } = await supabase
      .from('categories')
      .delete()
      .eq('household_id', currentUser.household_id)
      .eq('month', toMonth)
      .eq('year', toYear);

    if (delCatError) {
      return { error: delCatError };
    }

    let destinationHasGroups = false;
    let sortFloor = 0;
    if (hasSort) {
      const { data: tops, error: topError } = await supabase
        .from('categories')
        .select('sort_order')
        .eq('household_id', currentUser.household_id)
        .eq('month', toMonth)
        .eq('year', toYear)
        .order('sort_order', { ascending: false })
        .limit(1);
      if (topError && isMissingCategorySortOrder(topError)) {
        hasSort = false;
      } else if (
        !topError &&
        tops &&
        tops[0] &&
        typeof tops[0].sort_order === 'number'
      ) {
        destinationHasGroups = true;
        sortFloor = tops[0].sort_order;
      }
    }

    for (const [index, category] of (prevCategories || []).entries()) {
      let sortOrder: number | undefined;
      if (hasSort && destinationHasGroups) {
        sortOrder = sortFloor + index + 1;
      } else if (hasSort && typeof category.sort_order === 'number') {
        sortOrder = category.sort_order;
      }
      const { data: newCat, error: newCatError } = await insertCategory(
        supabase,
        {
          name: category.name,
          household_id: currentUser.household_id,
          month: toMonth,
          year: toYear,
          color: resolveCategoryColorKey(category.color, index),
          sort_order: sortOrder,
        },
      );
      if (newCatError) {
        return { error: newCatError };
      }
      for (const lineItem of category.line_items || []) {
        const row: {
          name: string | null;
          category_id: string;
          created_by: string;
          planned_amount: number | null;
          month: number;
          year: number;
          debt_id?: string | null;
          due_day?: number;
        } = {
          name: lineItem.name,
          category_id: newCat.id,
          created_by: currentUser.id,
          planned_amount: lineItem.planned_amount,
          month: toMonth,
          year: toYear,
        };
        if (Object.prototype.hasOwnProperty.call(lineItem, 'debt_id')) {
          row.debt_id = lineItem.debt_id;
        }
        if (typeof lineItem.due_day === 'number') row.due_day = lineItem.due_day;
        const { error: newLineItemError } = await supabase
          .from('line_items')
          .insert(row);
        if (newLineItemError) {
          return { error: newLineItemError };
        }
      }
    }

    const { data: prevIncome, error: prevIncomeError } = await supabase
      .from('income')
      .select('*')
      .eq('household_id', currentUser.household_id)
      .eq('month', fromMonth)
      .eq('year', fromYear);

    if (prevIncomeError) {
      return { error: prevIncomeError };
    }

    const { error: delIncomeError } = await supabase
      .from('income')
      .delete()
      .eq('household_id', currentUser.household_id)
      .eq('month', toMonth)
      .eq('year', toYear);

    if (delIncomeError) {
      return { error: delIncomeError };
    }

    for (const income of prevIncome || []) {
      const { error: newIncomeError } = await supabase
        .from('income')
        .insert({
          ...income,
          id: undefined,
          month: toMonth,
          year: toYear,
          created_at: undefined,
          updated_at: undefined,
        });
      if (newIncomeError) {
        return { error: newIncomeError };
      }
    }

    return { success: true };
  } finally {
    if (touchedDestinationMonth) {
      revalidateBudgetViews();
    }
  }
};