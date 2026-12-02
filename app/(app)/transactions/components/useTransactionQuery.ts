'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  readTransactionSearchParams,
  transactionsHref,
  type TransactionListQuery,
} from '@/lib/budget/transactionList';

/**
 * Filter state for the register.
 * The address bar stays in sync, but the month is not reloaded: Next treats
 * a history update as a restore, so the rows already on screen stay put.
 */
export function useTransactionQuery(
  initial: TransactionListQuery,
  monthParam: string,
) {
  const [query, setQuery] = useState(initial);
  const queryRef = useRef(query);
  queryRef.current = query;
  const timer = useRef<number | null>(null);

  const write = useCallback(
    (next: TransactionListQuery, mode: 'push' | 'replace') => {
      const href = transactionsHref(monthParam, next);
      if (mode === 'push') {
        window.history.pushState({}, '', href);
        return;
      }
      window.history.replaceState({}, '', href);
    },
    [monthParam],
  );

  useEffect(() => {
    function onPop() {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      const next = readTransactionSearchParams(
        new URLSearchParams(window.location.search),
      );
      queryRef.current = next;
      setQuery(next);
    }
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const update = useCallback(
    (patch: Partial<TransactionListQuery>) => {
      const next = { ...queryRef.current, ...patch };
      queryRef.current = next;
      setQuery(next);
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      write(next, 'push');
    },
    [write],
  );

  const setSearch = useCallback(
    (q: string) => {
      const next = { ...queryRef.current, q: q.slice(0, 80) };
      queryRef.current = next;
      setQuery(next);
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        write(queryRef.current, 'replace');
      }, 250);
    },
    [write],
  );

  return { query, update, setSearch };
}
