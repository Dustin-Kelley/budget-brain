import { revalidatePath } from 'next/cache';

const BUDGET_PEER_PATHS = ['/', '/transactions', '/accounts', '/debts'] as const;

/** Overview and sibling tabs — not `/plan` (Plan keeps optimistic local state). */
export function revalidateBudgetPeers() {
  for (const path of BUDGET_PEER_PATHS) {
    revalidatePath(path);
  }
}

/** Every tab including Plan (rollover failure, imports, debt edits, etc.). */
export function revalidateBudgetViews() {
  revalidateBudgetPeers();
  revalidatePath('/plan');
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