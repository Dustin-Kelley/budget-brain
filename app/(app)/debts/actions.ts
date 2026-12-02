'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { isMissingDebtsTable } from '@/lib/budget/schema';
import { parseDebtDraft, type DebtDraft } from '@/lib/debts/input';
import { redirect } from 'next/navigation';

function revalidateDebts(id?: string) {
  revalidatePath('/debts');
  revalidatePath('/plan');
  if (id) revalidatePath(`/debts/${id}`);
}

async function context() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) redirect('/welcome');
  const supabase = await createClient();
  return { supabase, householdId: currentUser.household_id };
}

function rowFromDraft(draft: DebtDraft, householdId: string) {
  const parsed = parseDebtDraft(draft);
  if (!parsed.ok) return parsed;
  const { value } = parsed;
  return {
    ok: true as const,
    row: {
      household_id: householdId,
      name: value.name,
      lender: value.lender,
      kind: value.kind,
      original_balance: value.originalBalance,
      balance: value.balance,
      balance_as_of: value.balanceAsOf,
      apr: value.apr,
      term_months: value.termMonths,
      required_payment: value.requiredPayment,
      planned_payment: value.plannedPayment,
      due_day: value.dueDay,
      start_date: value.startDate,
      final_payment_date: value.finalPaymentDate,
      notes: value.notes,
      archived: value.archived,
      updated_at: new Date().toISOString(),
    },
  };
}

export async function createDebt(draft: DebtDraft) {
  const { supabase, householdId } = await context();
  const built = rowFromDraft(draft, householdId);
  if (!built.ok) return { error: built.error, id: null };

  const { data, error } = await supabase
    .from('debts')
    .insert({ ...built.row, archived: false })
    .select('id')
    .single();

  if (error && isMissingDebtsTable(error)) {
    return {
      error: 'Debts save after the database update is applied.',
      id: null,
    };
  }
  if (error || !data) return { error: 'Could not save that debt.', id: null };
  revalidateDebts(data.id);
  return { error: null, id: data.id };
}

export async function updateDebt(id: string, draft: DebtDraft) {
  const { supabase, householdId } = await context();
  const built = rowFromDraft(draft, householdId);
  if (!built.ok) return { error: built.error };

  const { error } = await supabase
    .from('debts')
    .update(built.row)
    .eq('id', id)
    .eq('household_id', householdId);

  if (error && isMissingDebtsTable(error)) {
    return { error: 'Debts save after the database update is applied.' };
  }
  if (error) return { error: 'Could not save that debt.' };
  revalidateDebts(id);
  return { error: null };
}

export async function deleteDebt(id: string) {
  const { supabase, householdId } = await context();
  const { error } = await supabase
    .from('debts')
    .delete()
    .eq('id', id)
    .eq('household_id', householdId);
  if (error) return { error: 'Could not delete that debt.' };
  revalidateDebts();
  return { error: null };
}
