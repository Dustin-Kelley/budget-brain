/** True when PostgREST is talking to a database that has no transactions.account_id yet. */
export function isMissingAccountColumn(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('account_id')) return false;
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  return false;
}

/** True when PostgREST is talking to a database that has no categories.color yet. */
export function isMissingCategoryColor(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('color')) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  return false;
}

/** True when PostgREST is talking to a database that has no line_items.due_day yet. */
export function isMissingLineItemDueDay(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('due_day')) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  return false;
}

/** True when sort_order, or the swap function that writes it, is not on this database yet. */
export function isMissingCategorySortOrder(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  const namesSort =
    message.includes('sort_order') ||
    message.includes('swap_category_sort_order');
  if (!namesSort) return false;
  if (
    error.code === '42703' ||
    error.code === 'PGRST202' ||
    error.code === 'PGRST204'
  ) {
    return true;
  }
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  if (message.includes('could not find the function')) return true;
  return false;
}

/** True when the debts table is not on this database yet. */
export function isMissingDebtsTable(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('debts')) return false;
  if (error.code === 'PGRST205' || error.code === '42P01') return true;
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  return false;
}

/** True when line_items.debt_id is not on this database yet. */
export function isMissingDebtLink(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('debt_id')) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  return false;
}

/** True when public.users.avatar_url is not on this database yet. */
export function isMissingAvatarColumn(error: {
  code?: string;
  message?: string;
} | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('avatar_url')) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  if (message.includes('does not exist')) return true;
  if (message.includes('schema cache')) return true;
  return false;
}
