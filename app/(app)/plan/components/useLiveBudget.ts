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
  forceAdoptServer,
  handleIncomingServer,
  serverBudgetKey,
  type ServerAdoptionState,
} from '@/lib/budget/liveBudgetSync';
import {
  beginLocalHouseholdMutation,
  endLocalHouseholdMutation,
} from '@/lib/householdSync/client';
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
  /** Copy-forward replaces the whole month; refresh and force-adopt when the server responds. */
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
  const serverRef = useRef(server);
  const forceAdoptNextRef = useRef(false);
  const adoptionRef = useRef<ServerAdoptionState>({
    seenKey: serverBudgetKey(server),
    pendingSaves: 0,
    deferred: null,
  });

  serverRef.current = server;

  const adoptServer = useCallback((snapshot: BudgetMonth, key: string) => {
    setBudget(snapshot);
    budgetRef.current = snapshot;
    adoptionRef.current.seenKey = key;
    adoptionRef.current.deferred = null;
  }, []);

  const applyAdoptionResult = useCallback(
    (
      result: ServerAdoptionState & {
        adopt: BudgetMonth | null;
        adoptedKey: string | null;
      },
    ) => {
      adoptionRef.current = {
        seenKey: result.seenKey,
        pendingSaves: result.pendingSaves,
        deferred: result.deferred,
      };
      if (result.adopt && result.adoptedKey) {
        adoptServer(result.adopt, result.adoptedKey);
      }
    },
    [adoptServer],
  );

  useEffect(() => {
    const snapshot = serverRef.current;
    if (forceAdoptNextRef.current) {
      forceAdoptNextRef.current = false;
      applyAdoptionResult(forceAdoptServer(adoptionRef.current, snapshot));
      return;
    }
    applyAdoptionResult(handleIncomingServer(adoptionRef.current, snapshot));
  }, [server, applyAdoptionResult]);

  const reloadFromServer = useCallback(() => {
    forceAdoptNextRef.current = true;
    router.refresh();
  }, [router]);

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

      adoptionRef.current.pendingSaves += 1;
      beginLocalHouseholdMutation();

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
        return true;
      } finally {
        endLocalHouseholdMutation();
        applyAdoptionResult(endPendingSave(adoptionRef.current));
        if (options?.refresh) {
          forceAdoptNextRef.current = true;
          router.refresh();
        }
      }
    },
    [applyAdoptionResult, canonicalId, resolveId, router],
  );

  return { budget, commit, canonicalId, reloadFromServer };
}