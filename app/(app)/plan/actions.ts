'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { money } from '@/lib/budget/math';
import { acceptedDueDay } from '@/lib/budget/dueDay';
import {
  isMissingAccountColumn,
  isMissingCategoryColor,
  isMissingCategorySortOrder,
  isMissingDebtLink,
  isMissingLineItemDueDay,
} from '@/lib/budget/schema';
import { insertCategory } from '@/lib/budget/writeCategory';
import { isCategoryColorKey, nextCategoryColorKey } from '@/lib/category-colors';
import { listCategoryColorSlots } from '@/app/queries/categoryColors';
import { transactionsHaveAccountLink } from '@/app/queries/budgetAccountLink';
import { revalidateBudgetPeers } from '@/app/mutations/revalidateAppPaths';
import { cleanDescription, cleanName } from '@/lib/budget/names';
import type { BudgetKind } from '@/lib/budget/types';

function ok(): { error: null };
function ok<T extends Record<string, unknown>>(extra: T): { error: null } & T;
function ok<T extends Record<string, unknown>>(extra?: T) {
  revalidateBudgetPeers();
  if (!extra) {
    return { error: null };
  }
  return { error: null, ...extra };
}

async function context() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id || !currentUser.id) {
    redirect('/welcome');
  }

  const supabase = await createClient();
  return {
    supabase,
    userId: currentUser.id,
    householdId: currentUser.household_id,
  };
}

async function categoryOwned(
  supabase: Awaited<ReturnType<typeof createClient>>,
  categoryId: string,
  householdId: string,
) {
  const { data } = await supabase
    .from('categories')
    .select('id')
    .eq('id', categoryId)
    .eq('household_id', householdId)
    .maybeSingle();
  return Boolean(data);
}

async function lineItemOwned(
  supabase: Awaited<ReturnType<typeof createClient>>,
  lineItemId: string,
  householdId: string,
) {
  const { data: item } = await supabase
    .from('line_items')
    .select('id, category_id')
    .eq('id', lineItemId)
    .maybeSingle();

  if (!item) return false;

  const { data: category } = await supabase
    .from('categories')
    .select('id')
    .eq('id', item.category_id)
    .eq('household_id', householdId)
    .maybeSingle();

  return Boolean(category);
}

async function writeTransaction(
  supabase: Awaited<ReturnType<typeof createClient>>,
  row: {
    amount: number;
    description: string | null;
    date: string;
    line_item_id: string | null;
    type: BudgetKind;
    year: number;
    month: number;
    household_id: string;
    account_id?: string | null;
  },
  userId: string,
  id: string | undefined,
) {
  if (id) {
    const { error } = await supabase
      .from('transactions')
      .update(row)
      .eq('id', id)
      .eq('household_id', row.household_id);
    if (error) {
      return { error, message: 'Could not update that transaction.', id: null };
    }
    return { error: null, message: '', id };
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      ...row,
      created_by: userId,
    })
    .select('id')
    .single();
  if (error || !data) {
    return { error, message: 'Could not add that transaction.', id: null };
  }
  return { error: null, message: '', id: data.id };
}

export async function addIncomeLine(input: {
  name: string;
  amount: number;
  monthParam: string;
}) {
  const { supabase, userId, householdId } = await context();
  const name = cleanName(input.name);
  const amount = money(input.amount);
  if (!name) return { error: 'Name the paycheck.' };
  if (amount < 0) return { error: 'Amount cannot be negative.' };

  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(
    input.monthParam,
  );
  const { data, error } = await supabase
    .from('income')
    .insert({
      name,
      amount,
      created_by: userId,
      household_id: householdId,
      month: monthNumber,
      year: yearNumber,
    })
    .select('id')
    .single();

  if (error || !data) return { error: 'Could not add that income line.' };
  return ok({ id: data.id });
}

export async function saveIncomeLine(input: {
  id: string;
  name?: string;
  amount?: number;
}) {
  const { supabase, householdId } = await context();
  const patch: { name?: string; amount?: number } = {};

  if (input.name !== undefined) {
    const name = cleanName(input.name);
    if (!name) return { error: 'Name the paycheck.' };
    patch.name = name;
  }

  if (input.amount !== undefined) {
    const amount = money(input.amount);
    if (amount < 0) return { error: 'Amount cannot be negative.' };
    patch.amount = amount;
  }

  if (Object.keys(patch).length === 0) return { error: null };

  const { error } = await supabase
    .from('income')
    .update(patch)
    .eq('id', input.id)
    .eq('household_id', householdId);

  if (error) return { error: 'Could not update that income line.' };
  return ok();
}

export async function removeIncomeLine(id: string) {
  const { supabase, householdId } = await context();
  const { error } = await supabase
    .from('income')
    .delete()
    .eq('id', id)
    .eq('household_id', householdId);

  if (error) return { error: 'Could not remove that income line.' };
  return ok();
}

export async function addGroup(input: { name: string; monthParam: string }) {
  const { supabase, householdId } = await context();
  const name = cleanName(input.name);
  if (!name) return { error: 'Name the group.' };

  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(
    input.monthParam,
  );
  const slots = await listCategoryColorSlots(
    supabase,
    householdId,
    monthNumber,
    yearNumber,
  );
  if (slots.error) return { error: slots.error };

  const inserted = await insertCategory(supabase, {
    name,
    household_id: householdId,
    month: monthNumber,
    year: yearNumber,
    color: nextCategoryColorKey(slots.rows),
  });

  if (inserted.error || !inserted.data) return { error: 'Could not add that group.' };
  return ok({ id: inserted.data.id });
}

export async function renameGroup(input: { id: string; name: string }) {
  const { supabase, householdId } = await context();
  const name = cleanName(input.name);
  if (!name) return { error: 'Name the group.' };

  const { error } = await supabase
    .from('categories')
    .update({ name })
    .eq('id', input.id)
    .eq('household_id', householdId);

  if (error) return { error: 'Could not rename that group.' };
  return ok();
}

export async function setGroupColor(input: { id: string; color: string }) {
  const { supabase, householdId } = await context();
  if (!isCategoryColorKey(input.color)) {
    return { error: 'Pick a color from the palette.' };
  }

  const owned = await categoryOwned(supabase, input.id, householdId);
  if (!owned) return { error: 'That group is not in this household.' };

  const { error } = await supabase
    .from('categories')
    .update({ color: input.color })
    .eq('id', input.id)
    .eq('household_id', householdId);

  if (error && isMissingCategoryColor(error)) {
    return { error: 'Colors show up after the database update is applied.' };
  }
  if (error) return { error: 'Could not save that color.' };
  return ok();
}

export async function removeGroup(id: string) {
  const { supabase, householdId } = await context();
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
    .eq('household_id', householdId);

  if (error) return { error: 'Could not remove that group.' };
  return ok();
}

export async function addItem(input: {
  categoryId: string;
  name: string;
  monthParam: string;
  dueDay?: number | null;
}) {
  const { supabase, userId, householdId } = await context();
  const name = cleanName(input.name);
  if (!name) return { error: 'Name the item.' };

  const due = acceptedDueDay(input.dueDay ?? null);
  if (!due.ok || due.dueDay === undefined) {
    return { error: 'Pick a day from 1 to 31.' };
  }

  const owned = await categoryOwned(supabase, input.categoryId, householdId);
  if (!owned) return { error: 'That group is not in this household.' };

  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(
    input.monthParam,
  );
  const row: {
    name: string;
    category_id: string;
    created_by: string;
    planned_amount: number;
    month: number;
    year: number;
    due_day?: number;
  } = {
    name,
    category_id: input.categoryId,
    created_by: userId,
    planned_amount: 0,
    month: monthNumber,
    year: yearNumber,
  };
  if (due.dueDay !== null) row.due_day = due.dueDay;

  const { data, error } = await supabase
    .from('line_items')
    .insert(row)
    .select('id')
    .single();

  if (error && isMissingLineItemDueDay(error)) {
    return { error: 'Due dates show up after the database update is applied.' };
  }
  if (error || !data) return { error: 'Could not add that item.' };
  return ok({ id: data.id });
}

export async function saveItem(input: {
  id: string;
  name?: string;
  planned?: number;
  debtId?: string | null;
  dueDay?: number | null;
}) {
  const { supabase, householdId } = await context();
  const owned = await lineItemOwned(supabase, input.id, householdId);
  if (!owned) return { error: 'That item is not in this household.' };

  const patch: {
    name?: string;
    planned_amount?: number;
    debt_id?: string | null;
    due_day?: number | null;
  } = {};
  if (input.name !== undefined) {
    const name = cleanName(input.name);
    if (!name) return { error: 'Name the item.' };
    patch.name = name;
  }
  if (input.planned !== undefined) {
    const planned = money(input.planned);
    if (planned < 0) return { error: 'Planned amount cannot be negative.' };
    patch.planned_amount = planned;
  }
  if (input.dueDay !== undefined) {
    const due = acceptedDueDay(input.dueDay);
    if (!due.ok || due.dueDay === undefined) {
      return { error: 'Pick a day from 1 to 31.' };
    }
    patch.due_day = due.dueDay;
  }
  if (input.debtId !== undefined) {
    if (input.debtId === null) {
      patch.debt_id = null;
    } else {
      const { data: debt } = await supabase
        .from('debts')
        .select('id')
        .eq('id', input.debtId)
        .eq('household_id', householdId)
        .maybeSingle();
      if (!debt) return { error: 'That debt is not in this household.' };
      patch.debt_id = input.debtId;
    }
  }
  if (Object.keys(patch).length === 0) return { error: null };

  const { error } = await supabase
    .from('line_items')
    .update(patch)
    .eq('id', input.id);

  if (error && isMissingDebtLink(error)) {
    return { error: 'Linking a debt waits for the database update.' };
  }
  if (error && isMissingLineItemDueDay(error)) {
    if (patch.due_day != null) {
      return {
        error: 'Due dates show up after the database update is applied.',
      };
    }
    const rest = { ...patch };
    delete rest.due_day;
    if (Object.keys(rest).length === 0) return { error: null };
    const retry = await supabase
      .from('line_items')
      .update(rest)
      .eq('id', input.id);
    if (retry.error && isMissingDebtLink(retry.error)) {
      return { error: 'Linking a debt waits for the database update.' };
    }
    if (retry.error) return { error: 'Could not update that item.' };
    return ok();
  }
  if (error) return { error: 'Could not update that item.' };
  return ok();
}

export async function removeItem(id: string) {
  const { supabase, householdId } = await context();
  const owned = await lineItemOwned(supabase, id, householdId);
  if (!owned) return { error: 'That item is not in this household.' };

  const { error } = await supabase.from('line_items').delete().eq('id', id);
  if (error) return { error: 'Could not remove that item.' };
  return ok();
}

export async function saveTransaction(input: {
  id?: string;
  amount: number;
  description: string;
  date: string;
  lineItemId: string | null;
  accountId?: string | null;
  kind: BudgetKind;
  monthParam: string;
}) {
  const { supabase, userId, householdId } = await context();
  const amount = money(input.amount);
  if (amount <= 0) return { error: 'Enter an amount greater than zero.' };
  if (input.kind !== 'expense' && input.kind !== 'income') {
    return { error: 'Choose expense or income.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { error: 'Enter a valid date.' };
  }

  let lineItemId = input.lineItemId;
  if (lineItemId) {
    const owned = await lineItemOwned(supabase, lineItemId, householdId);
    if (!owned) return { error: 'That budget item is not in this household.' };
  } else {
    lineItemId = null;
  }

  const description = cleanDescription(input.description);
  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(
    input.monthParam,
  );
  const row: {
    amount: number;
    description: string | null;
    date: string;
    line_item_id: string | null;
    type: BudgetKind;
    year: number;
    month: number;
    household_id: string;
    account_id?: string | null;
  } = {
    amount,
    description,
    date: input.date,
    line_item_id: lineItemId,
    type: input.kind,
    year: yearNumber,
    month: monthNumber,
    household_id: householdId,
  };

  const wantsAccount = input.accountId !== undefined;
  if (wantsAccount) {
    const linked = await transactionsHaveAccountLink();
    if (linked) {
      const accountId = input.accountId || null;
      if (accountId) {
        const { data: account } = await supabase
          .from('accounts')
          .select('id')
          .eq('id', accountId)
          .eq('household_id', householdId)
          .maybeSingle();
        if (!account) {
          return { error: 'That account is not in this household.' };
        }
      }
      row.account_id = accountId;
    }
  }

  const saved = await writeTransaction(supabase, row, userId, input.id);
  if (saved.error && row.account_id !== undefined && isMissingAccountColumn(saved.error)) {
    delete row.account_id;
    const retry = await writeTransaction(supabase, row, userId, input.id);
    if (retry.error) return { error: retry.message };
    return ok({ id: retry.id });
  }
  if (saved.error) return { error: saved.message };

  return ok({ id: saved.id });
}

export async function removeTransaction(id: string) {
  const { supabase, householdId } = await context();
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('household_id', householdId);

  if (error) return { error: 'Could not remove that transaction.' };
  return ok();
}

/** Creates this month's plan from the recent template or starter defaults. */
export async function startBudgetMonth(toMonth: string) {
  const { ensureBudgetMonthFromRecent } = await import(
    '@/app/mutations/ensureBudgetMonthFromRecent'
  );
  const { ensureBudgetDefaults } = await import(
    '@/app/mutations/ensureBudgetDefaults'
  );

  const ensured = await ensureBudgetMonthFromRecent(toMonth, {
    revalidate: true,
  });
  if (!ensured.ok) {
    return { error: ensured.error };
  }
  if (ensured.copied || ensured.status === 'already_has_plan') {
    return { error: null };
  }
  if (ensured.status === 'no_source') {
    const seeded = await ensureBudgetDefaults(toMonth);
    if (!seeded.ok) {
      return { error: seeded.error ?? 'Could not start a budget for this month.' };
    }
    if (!seeded.seeded) {
      return {
        error:
          'This month is still empty. Add a group below, or copy a month that already has a plan.',
      };
    }
    return { error: null };
  }
  return { error: 'Could not start a budget for this month.' };
}

export async function copyPreviousBudget(input: {
  fromMonth: string;
  toMonth: string;
}) {
  const { ensureBudgetMonthFromRecent } = await import(
    '@/app/mutations/ensureBudgetMonthFromRecent'
  );
  const ensured = await ensureBudgetMonthFromRecent(input.toMonth, {
    revalidate: true,
  });
  if (!ensured.ok) {
    return { error: ensured.error };
  }
  if (ensured.status === 'already_has_plan') {
    return {
      error: 'This month already has groups. Copy is only for an empty month.',
    };
  }
  if (ensured.status === 'no_source') {
    return { error: 'No earlier month has a plan to copy.' };
  }
  if (!ensured.copied) {
    return { error: 'Could not copy last month.' };
  }
  return { error: null };
}

export async function moveCategoryOrder(input: {
  categoryId: string;
  neighborId: string;
}) {
  const { supabase, householdId } = await context();
  if (!input.categoryId || !input.neighborId) {
    return { error: 'Choose a group to move.' };
  }
  if (input.categoryId === input.neighborId) return { error: null };

  const { data: rows, error: readError } = await supabase
    .from('categories')
    .select('id, month, year')
    .eq('household_id', householdId)
    .in('id', [input.categoryId, input.neighborId]);

  if (readError) return { error: 'Could not reorder that group.' };
  if (!rows || rows.length !== 2) {
    return { error: 'That group is not in this household.' };
  }

  const [first, second] = rows;
  if (first.month !== second.month || first.year !== second.year) {
    return { error: 'Those groups are not in the same month.' };
  }

  const { error } = await supabase.rpc('swap_category_sort_order', {
    category_id: input.categoryId,
    neighbor_id: input.neighborId,
  });

  if (error && isMissingCategorySortOrder(error)) {
    return { error: 'Order saves after the database update is applied.' };
  }
  if (error) return { error: 'Could not reorder that group.' };
  return ok();
}
