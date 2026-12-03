'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { budgetMonthPeriodFromSearch } from '@/lib/budget/liveBudgetSync';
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
 * INSERT/UPDATE use household_id (or month/year for line_items). DELETE cannot
 * use Realtime filters; those channels are unfiltered and debounced (RLS applies).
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
  const monthPeriodRef = useRef(budgetMonthPeriodFromSearch(null));

  pathnameRef.current = pathname;
  monthPeriodRef.current = budgetMonthPeriodFromSearch(
    searchParams.get('month'),
  );

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`household-budget-${householdId}`);

    const schedule = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (pathnameRef.current.startsWith('/plan')) {
          if (!toastShownRef.current) {
            toastShownRef.current = true;
            toast.message('Budget changed on another device', {
              description:
                'Reload the plan to load the latest groups and amounts.',
              action: {
                label: 'Reload plan',
                onClick: () => {
                  window.dispatchEvent(new Event('bb-reload-plan'));
                },
              },
            });
          }
          return;
        }
        router.refresh();
      }, REFRESH_DEBOUNCE_MS);
    };

    const lineItemMatchesView = (row: LineItemRow | null) => {
      if (!row) return false;
      const period = monthPeriodRef.current;
      return row.month === period.month && row.year === period.year;
    };

    for (const table of HOUSEHOLD_FILTER_TABLES) {
      channel.on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table,
          filter: `household_id=eq.${householdId}`,
        },
        schedule,
      );
      channel.on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table,
          filter: `household_id=eq.${householdId}`,
        },
        schedule,
      );
      channel.on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table,
        },
        schedule,
      );
    }

    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'line_items' },
      (payload) => {
        if (!lineItemMatchesView((payload.new as LineItemRow | null) ?? null)) {
          return;
        }
        schedule();
      },
    );
    channel.on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'line_items' },
      (payload) => {
        if (!lineItemMatchesView((payload.new as LineItemRow | null) ?? null)) {
          return;
        }
        schedule();
      },
    );
    channel.on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'line_items' },
      (payload) => {
        if (!lineItemMatchesView((payload.old as LineItemRow | null) ?? null)) {
          return;
        }
        schedule();
      },
    );

    channel.subscribe();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      toastShownRef.current = false;
      void supabase.removeChannel(channel);
    };
  }, [householdId, router]);

  return null;
}