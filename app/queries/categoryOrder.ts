import { cache } from 'react';
import { createClient } from '@/utils/supabase/server';
import { isMissingCategorySortOrder } from '@/lib/budget/schema';

/**
 * sort_order is optional until the category order migration is applied.
 * A missing column is a normal state, not a failed budget.
 */
export const categoriesHaveSortOrder = cache(
  async function categoriesHaveSortOrder() {
    const supabase = await createClient();
    const { error } = await supabase
      .from('categories')
      .select('sort_order')
      .limit(1);

    if (!error) return true;
    if (!isMissingCategorySortOrder(error)) {
      console.error('categories sort_order column:', error.message);
    }
    return false;
  },
);
