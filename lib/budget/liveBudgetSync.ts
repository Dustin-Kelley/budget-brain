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

/** Incoming RSC after a server action (any revalidated path). */
export function handleIncomingServer(
  state: ServerAdoptionState,
  server: BudgetMonth,
  clientKey?: string,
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
  if (
    state.pendingSaves > 0 ||
    (clientKey && clientKey !== key && clientKey !== state.seenKey)
  ) {
    return {
      ...state,
      deferred: { budget: server, key },
      adopt: null,
      adoptedKey: null,
    };
  }
  return {
    seenKey: key,
    pendingSaves: state.pendingSaves,
    deferred: null,
    adopt: server,
    adoptedKey: key,
  };
}

export function beginPendingSave(state: ServerAdoptionState): ServerAdoptionState {
  return { ...state, pendingSaves: state.pendingSaves + 1 };
}

export function endPendingSave(
  state: ServerAdoptionState,
  clientKey?: string,
): ServerAdoptionState & {
  adopt: BudgetMonth | null;
  adoptedKey: string | null;
} {
  const pendingSaves = Math.max(0, state.pendingSaves - 1);
  if (pendingSaves > 0) {
    return { ...state, pendingSaves, adopt: null, adoptedKey: null };
  }
  if (state.deferred) {
    if (
      clientKey &&
      clientKey !== state.deferred.key &&
      clientKey !== state.seenKey
    ) {
      return { ...state, pendingSaves, adopt: null, adoptedKey: null };
    }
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

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Parses the `month` search param (`December-2026`) for Realtime filters. */
export function parseBudgetMonthParam(param: string | null): {
  month: number;
  year: number;
} | null {
  if (!param) return null;
  const [name, yearStr] = param.split('-');
  const monthIndex = MONTH_NAMES.findIndex(
    (m) => m.toLowerCase() === name?.toLowerCase(),
  );
  const year = Number(yearStr);
  if (monthIndex < 0 || !Number.isFinite(year)) return null;
  return { month: monthIndex + 1, year };
}