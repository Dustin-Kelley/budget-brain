import { cookies } from 'next/headers';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getAuthUser } from '@/app/queries/getAuthUser';
import { initialsFromName, resolveUserAvatarUrl } from '@/lib/avatar';
import { HouseholdBudgetRealtime } from '@/components/realtime/HouseholdBudgetRealtime';
import { AppFrame, NavModeProvider } from './AppFrame';
import { NAV_MODE_COOKIE, type NavMode } from './nav';

export async function getNavMode(): Promise<NavMode> {
  const store = await cookies();
  return store.get(NAV_MODE_COOKIE)?.value === 'sidebar' ? 'sidebar' : 'top';
}

/**
 * App chrome. Nav mode comes from a cookie so the correct layout is rendered
 * on the server — no flash of the wrong shell on first paint.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const [mode, { currentUser }, { user }] = await Promise.all([
    getNavMode(),
    getCurrentUser(),
    getAuthUser(),
  ]);

  const initial = initialsFromName(
    currentUser?.first_name,
    currentUser?.last_name,
    currentUser?.email || user.email,
  );
  const imageUrl = resolveUserAvatarUrl(
    currentUser?.avatar_url,
    user.user_metadata,
    currentUser?.id,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );

  const householdId = currentUser?.household_id;

  return (
    <NavModeProvider initial={mode}>
      {householdId ? (
        <HouseholdBudgetRealtime householdId={householdId} />
      ) : null}
      <AppFrame
        initial={initial}
        imageUrl={imageUrl}
      >
        {children}
      </AppFrame>
    </NavModeProvider>
  );
}
