import { parseMonthParam } from '@/lib/budget/month';
import type { BudgetMonth } from '@/lib/budget/types';

/** Fingerprint of server-rendered budget props; when unchanged, keep client edits. */
export function serverBudgetKey(budget: BudgetMonth) {
  const groups = budget.groups
    .map(
      (group) =>
        `${group.id}:${group.name}:${group.colorKey}:${group.items
          .map(
            (item) =>
              `${item.id}:${item.name}:${item.planned}:${item.dueDay ?? ''}`,
          )
          .join(',')}`,
    )
    .join('|');
  const income = budget.income
    .map((row) => `${row.id}:${row.name}:${row.amount}`)
    .join('|');
  const transactions = budget.transactions
    .map(
      (txn) =>
        `${txn.id}:${txn.amount}:${txn.lineItemId}:${txn.description}:${txn.date}:${txn.kind}:${txn.accountId}`,
    )
    .join('|');
  return `${budget.monthParam}#${income}#${groups}#${transactions}#${budget.loadError ?? ''}`;
}

export type DeferredServerSnapshot = {
  budget: BudgetMonth;
  key: string;
};

export type ServerAdoptionState = {
  seenKey: string;
  pendingSaves: number;
  deferred: DeferredServerSnapshot | null;
};

/** Same default as `getBudgetMonth` when the URL has no `month` param. */
export function budgetMonthPeriodFromSearch(param: string | null): {
  month: number;
  year: number;
} {
  if (param) {
    const parsed = parseMonthParam(param);
    if (parsed) {
      return { month: parsed.monthNumber, year: parsed.year };
    }
  }
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

/** Incoming RSC after a server action (any revalidated path). */
export function handleIncomingServer(
  state: ServerAdoptionState,
  server: BudgetMonth,
): ServerAdoptionState & {
  adopt: BudgetMonth | null;
  adoptedKey: string | null;
} {
  const key = serverBudgetKey(server);
  if (key === state.seenKey) {
    return {
      ...state,
      adopt: null,
      adoptedKey: null,
    };
  }
  if (state.pendingSaves > 0) {
    return {
      ...state,
      deferred: { budget: server, key },
      adopt: null,
      adoptedKey: null,
    };
  }
  return {
    seenKey: key,
    pendingSaves: 0,
    deferred: null,
    adopt: server,
    adoptedKey: key,
  };
}

export function beginPendingSave(state: ServerAdoptionState): ServerAdoptionState {
  return { ...state, pendingSaves: state.pendingSaves + 1 };
}

/** Decrements pending once; adopts the latest deferred snapshot when idle. */
export function endPendingSave(state: ServerAdoptionState): ServerAdoptionState & {
  adopt: BudgetMonth | null;
  adoptedKey: string | null;
} {
  const pendingSaves = Math.max(0, state.pendingSaves - 1);
  if (pendingSaves > 0) {
    return { ...state, pendingSaves, adopt: null, adoptedKey: null };
  }
  if (state.deferred) {
    return {
      seenKey: state.deferred.key,
      pendingSaves,
      deferred: null,
      adopt: state.deferred.budget,
      adoptedKey: state.deferred.key,
    };
  }
  return { ...state, pendingSaves, adopt: null, adoptedKey: null };
}

/** Copy last month, Reload plan, and other explicit full-sync actions. */
export function forceAdoptServer(
  state: ServerAdoptionState,
  server: BudgetMonth,
): ServerAdoptionState & {
  adopt: BudgetMonth | null;
  adoptedKey: string | null;
} {
  const key = serverBudgetKey(server);
  return {
    seenKey: key,
    pendingSaves: state.pendingSaves,
    deferred: null,
    adopt: server,
    adoptedKey: key,
  };
}