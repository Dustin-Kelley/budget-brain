'use server';

import { getBudgetMonth } from '@/app/queries/getBudgetMonth';

export async function loadBudgetForTransaction(month?: string) {
  const budget = await getBudgetMonth(month);
  return {
    groups: budget.groups,
    accounts: budget.accounts,
    accountsLinked: budget.accountsLinked,
    monthParam: budget.monthParam,
  };
}