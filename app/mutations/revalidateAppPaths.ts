import { revalidatePath } from 'next/cache';

/** Budget, ledger, and overview routes that share household data. */
export function revalidateBudgetViews() {
  revalidatePath('/');
  revalidatePath('/plan');
  revalidatePath('/transactions');
  revalidatePath('/accounts');
  revalidatePath('/debts');
}

export function revalidateDebtViews(debtId?: string) {
  revalidatePath('/');
  revalidatePath('/debts');
  revalidatePath('/plan');
  if (debtId) revalidatePath(`/debts/${debtId}`);
}

/** Drop cached authenticated UI after logout. */
export function revalidateAuthenticatedApp() {
  revalidatePath('/', 'layout');
}