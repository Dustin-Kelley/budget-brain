'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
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

/**
 * Refetch server data when another device edits the household budget.
 * RLS limits postgres_changes to readable rows. On `/plan`, show a toast instead
 * of router.refresh so optimistic edits are not wiped mid-typing.
 */
export function HouseholdBudgetRealtime({
  householdId,
}: {
  householdId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastShownRef = useRef(false);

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
            toast.message('Budget updated elsewhere', {
              description: 'Switch tabs or reload to see the latest plan.',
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

    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'line_items' },
      schedule,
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