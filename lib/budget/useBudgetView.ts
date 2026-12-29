'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { BudgetView } from '@/lib/budget/types';

export const BUDGET_VIEW_STORAGE = 'bb-budget-view';
const BUDGET_VIEW_EVENT = 'bb-budget-view-change';

/** Used when localStorage is unreadable or writes fail (private mode, quota, policy). */
let memoryFallback: BudgetView = 'planned';

function readStoredBudgetView(): BudgetView {
  if (typeof window === 'undefined') return 'planned';
  try {
    const stored = localStorage.getItem(BUDGET_VIEW_STORAGE);
    if (stored === 'planned' || stored === 'spent' || stored === 'remaining') {
      memoryFallback = stored;
      return stored;
    }
  } catch {
    return memoryFallback;
  }
  return memoryFallback;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(BUDGET_VIEW_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(BUDGET_VIEW_EVENT, onStoreChange);
  };
}

export function useBudgetView(): [BudgetView, (view: BudgetView) => void] {
  const view = useSyncExternalStore<BudgetView>(
    subscribe,
    readStoredBudgetView,
    () => 'planned',
  );

  const setView = useCallback((next: BudgetView) => {
    memoryFallback = next;
    try {
      localStorage.setItem(BUDGET_VIEW_STORAGE, next);
    } catch {
      try {
        localStorage.removeItem(BUDGET_VIEW_STORAGE);
      } catch {
        /* ignore */
      }
    }
    window.dispatchEvent(new Event(BUDGET_VIEW_EVENT));
  }, []);

  return [view, setView];
}