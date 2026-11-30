import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/supabase/supabase';
import {
  isMissingCategoryColor,
  isMissingCategorySortOrder,
} from '@/lib/budget/schema';

type Client = SupabaseClient<Database>;
type CategoryInsert = Database['public']['Tables']['categories']['Insert'];

function withoutMissingColumns(
  row: CategoryInsert,
  error: { code?: string; message?: string },
) {
  const next = { ...row };
  let stripped = false;
  if (next.color != null && isMissingCategoryColor(error)) {
    delete next.color;
    stripped = true;
  }
  if (next.sort_order != null && isMissingCategorySortOrder(error)) {
    delete next.sort_order;
    stripped = true;
  }
  if (!stripped) return null;
  return next;
}

/**
 * Insert a budget group. If color or sort_order is not on this database yet,
 * save the row without that column so planning still works.
 */
export async function insertCategory(supabase: Client, row: CategoryInsert) {
  let payload: CategoryInsert = { ...row };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await supabase
      .from('categories')
      .insert(payload)
      .select('id')
      .single();
    if (!result.error) return result;

    const next = withoutMissingColumns(payload, result.error);
    if (!next) return result;
    payload = next;
  }

  return supabase.from('categories').insert(payload).select('id').single();
}
