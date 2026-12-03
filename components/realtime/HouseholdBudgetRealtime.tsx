'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  noteHouseholdSyncVersion,
  shouldIgnoreHouseholdSyncEvent,
} from '@/lib/householdSync/client';
import { createClient } from '@/utils/supabase/client';

const REFRESH_DEBOUNCE_MS = 500;

type HouseholdSyncRow = {
  household_id: string;
  version: number;
  updated_at?: string;
};

/**
 * Listens for household_sync bumps (RLS-scoped) and debounce-refreshes other tabs.
 * Plan shows a reload toast instead of auto-refreshing optimistic edits.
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
    const channel = supabase.channel(`household-sync-${householdId}`);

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

    const onSyncChange = (payload: { new: Record<string, unknown> | null }) => {
      const row = payload.new as HouseholdSyncRow | null;
      if (!row || row.household_id !== householdId) return;
      if (shouldIgnoreHouseholdSyncEvent(row.version)) return;
      noteHouseholdSyncVersion(row.version);
      schedule();
    };

    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'household_sync',
        filter: `household_id=eq.${householdId}`,
      },
      onSyncChange,
    );
    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'household_sync',
        filter: `household_id=eq.${householdId}`,
      },
      onSyncChange,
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