'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  isTempId,
  replaceClientId,
  type SaveResult,
} from '@/lib/budget/draft';
import {
  endPendingSave,
  handleIncomingServer,
  serverBudgetKey,
  type ServerAdoptionState,
} from '@/lib/budget/liveBudgetSync';
import type { BudgetMonth } from '@/lib/budget/types';

export type CommitContext = {
  /** Wait until a just-added row has a real id. Null when that add failed. */
  resolveId: (id: string) => Promise<string | null>;
  canonicalId: (id: string) => string;
};

export type CommitOptions = {
  success?: string;
  apply?: (
    current: BudgetMonth,
    canonicalId: (id: string) => string,
  ) => BudgetMonth;
  /** Put just this edit back. Later edits on the screen stay. */
  undo?: (
    current: BudgetMonth,
    canonicalId: (id: string) => string,
  ) => BudgetMonth;
  tempId?: string;
  /** Copy-forward replaces the whole month, so the screen waits for the server. */
  refresh?: boolean;
};

export type Commit = (
  action: (ctx: CommitContext) => Promise<SaveResult>,
  options?: CommitOptions,
) => Promise<boolean>;

export function useLiveBudget(server: BudgetMonth) {
  const router = useRouter();
  const [budget, setBudget] = useState(server);
  const budgetRef = useRef(budget);
  const realIds = useRef(new Map<string, string>());
  const idWaits = useRef(new Map<string, Promise<string | null>>());
  const adoptionRef = useRef<ServerAdoptionState>({
    seenKey: serverBudgetKey(server),
    pendingSaves: 0,
    deferred: null,
  });

  const adoptServer = useCallback((snapshot: BudgetMonth, key: string) => {
    setBudget(snapshot);
    budgetRef.current = snapshot;
    adoptionRef.current.seenKey = key;
    adoptionRef.current.deferred = null;
  }, []);

  const flushDeferredIfIdle = useCallback(() => {
    const finished = endPendingSave(
      adoptionRef.current,
      serverBudgetKey(budgetRef.current),
    );
    adoptionRef.current = {
      seenKey: finished.seenKey,
      pendingSaves: finished.pendingSaves,
      deferred: finished.deferred,
    };
    if (finished.adopt && finished.adoptedKey) {
      adoptServer(finished.adopt, finished.adoptedKey);
    }
  }, [adoptServer]);

  useEffect(() => {
    const result = handleIncomingServer(
      adoptionRef.current,
      server,
      serverBudgetKey(budgetRef.current),
    );
    adoptionRef.current = {
      seenKey: result.seenKey,
      pendingSaves: result.pendingSaves,
      deferred: result.deferred,
    };
    if (result.adopt && result.adoptedKey) {
      adoptServer(result.adopt, result.adoptedKey);
    }
  }, [server, adoptServer]);

  const canonicalId = useCallback((id: string) => {
    return realIds.current.get(id) ?? id;
  }, []);

  const resolveId = useCallback(async (id: string) => {
    if (!isTempId(id)) return id;
    const known = realIds.current.get(id);
    if (known) return known;
    const wait = idWaits.current.get(id);
    if (!wait) return null;
    return wait;
  }, []);

  const commit = useCallback<Commit>(
    async (action, options) => {
      const tempId = options?.tempId;
      const settle: { current: ((id: string | null) => void) | null } = {
        current: null,
      };
      if (tempId && !idWaits.current.has(tempId)) {
        const wait = new Promise<string | null>((resolve) => {
          settle.current = resolve;
        });
        idWaits.current.set(tempId, wait);
      }

      adoptionRef.current = {
        ...adoptionRef.current,
        pendingSaves: adoptionRef.current.pendingSaves + 1,
      };

      if (options?.apply) {
        const optimistic = options.apply(budgetRef.current, canonicalId);
        budgetRef.current = optimistic;
        setBudget(optimistic);
      }

      try {
        const result = await action({ resolveId, canonicalId });

        if (result.skipped) {
          if (options?.undo) {
            const undone = options.undo(budgetRef.current, canonicalId);
            budgetRef.current = undone;
            setBudget(undone);
          }
          settle.current?.(null);
          if (tempId) idWaits.current.delete(tempId);
          return true;
        }

        if (result.error) {
          if (options?.undo) {
            const undone = options.undo(budgetRef.current, canonicalId);
            budgetRef.current = undone;
            setBudget(undone);
          }
          settle.current?.(null);
          if (tempId) idWaits.current.delete(tempId);
          toast.error(result.error);
          return false;
        }

        if (tempId && result.id) {
          realIds.current.set(tempId, result.id);
          const swapped = replaceClientId(budgetRef.current, tempId, result.id);
          budgetRef.current = swapped;
          setBudget(swapped);
          settle.current?.(result.id);
          idWaits.current.delete(tempId);
        } else {
          settle.current?.(null);
          if (tempId) idWaits.current.delete(tempId);
        }

        if (options?.success) toast.success(options.success);
        if (options?.refresh) router.refresh();
        return true;
      } finally {
        adoptionRef.current = {
          ...adoptionRef.current,
          pendingSaves: Math.max(0, adoptionRef.current.pendingSaves - 1),
        };
        flushDeferredIfIdle();
      }
    },
    [canonicalId, flushDeferredIfIdle, resolveId, router],
  );

  return { budget, commit, canonicalId };
}