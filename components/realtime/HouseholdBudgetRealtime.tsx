'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { parseBudgetMonthParam } from '@/lib/budget/liveBudgetSync';
import { createClient } from '@/utils/supabase/client';

const HOUSEHOLD_FILTER_TABLES = [
  'categories',
  'income',
  'transactions',
  'debts',
  'accounts',
  'ledger_transactions',
] as const;

const REFRESH_DEBOUNCE_MS = 500;

type LineItemRow = {
  month?: number | null;
  year?: number | null;
};

/**
 * Refetch server data when another device edits the household budget.
 * Table subscriptions use household_id where the column exists. line_items has
 * no household_id; subscribe with month=eq when the header month is known and
 * drop events whose year does not match (RLS still limits rows to this user).
 */
export function HouseholdBudgetRealtime({
  householdId,
}: {
  householdId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pathnameRef = useRef(pathname);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastShownRef = useRef(false);
  const viewedMonth = searchParams.get('month');
  const viewedPeriod = parseBudgetMonthParam(viewedMonth);

  pathnameRef.current = pathname;

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`household-budget-${householdId}`);

    const schedule = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (pathnameRef.current.startsWith('/plan')) {
          if (!toastShownRef.current) {
            toastShownRef.current = true;
            toast.message('Someone else changed this budget', {
              description:
                'Another device or household member updated the plan. Reload to pull their version.',
              action: {
                label: 'Reload plan',
                onClick: () => router.refresh(),
              },
            });
          }
          return;
        }
        router.refresh();
      }, REFRESH_DEBOUNCE_MS);
    };

    for (const table of HOUSEHOLD_FILTER_TABLES) {
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `household_id=eq.${householdId}`,
        },
        schedule,
      );
    }

    if (viewedPeriod) {
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'line_items',
          filter: `month=eq.${viewedPeriod.month}`,
        },
        (payload) => {
          const row = (payload.new ?? payload.old) as LineItemRow | null;
          if (!row || row.year !== viewedPeriod.year) return;
          schedule();
        },
      );
    }

    channel.subscribe();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      toastShownRef.current = false;
      void supabase.removeChannel(channel);
    };
  }, [householdId, router, viewedMonth, viewedPeriod]);

  return null;
}