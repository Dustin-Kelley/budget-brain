import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getAccounts } from '@/app/queries/getAccounts';
import { getNavMode } from '@/components/shell/AppShell';
import { Icon } from '@/components/shell/Icon';
import {
  ConnectionsSkeleton,
  HouseholdSkeleton,
  ProfileSkeleton,
} from '@/components/skeletons/SettingsSkeleton';
import LogoutButton from '@/components/app/LogoutButton';
import { ResetBudgetButton } from '@/app/components/ResetBudgetButton';
import { readColorThemeCookie } from '@/app/queries/colorThemeCookie';
import { themeFromAccountRow } from '@/app/queries/getColorTheme';
import { AppearanceSettings } from './components/AppearanceSettings';
import { HouseHold } from './components/HouseHold';
import { Profile } from './components/Profile';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const [{ currentUser }, navMode, cookieTheme] = await Promise.all([
    getCurrentUser(),
    getNavMode(),
    readColorThemeCookie(),
  ]);

  if (!currentUser) redirect('/welcome');

  const accountTheme = themeFromAccountRow(currentUser);
  const colorTheme = accountTheme ?? cookieTheme;

  return (
    <div className='flex max-w-[820px] flex-col gap-[30px]'>
      <div>
        <span className='bb-kicker'>Settings</span>
        <h1 className='bb-title mt-1.5'>Appearance</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          Pick a color theme and a light or dark mode. Choose whether the app
          navigates from a sidebar or a top bar. Each one applies the moment
          you tap it.
        </p>
      </div>

      <AppearanceSettings
        navMode={navMode}
        colorTheme={colorTheme}
        accountTheme={accountTheme ?? null}
      />

      <section>
        <div className='bb-kicker mb-3'>Connections</div>
        <Suspense fallback={<ConnectionsSkeleton />}>
          <Connections />
        </Suspense>
      </section>

      <section>
        <div className='bb-kicker mb-3'>Preferences</div>
        <div className='bb-card px-4 py-2 sm:px-[22px]'>
          <div className='bb-row flex-wrap'>
            <span className='min-w-0 flex-1'>Currency</span>
            <span className='text-[var(--bb-sub)]'>US dollar · $</span>
          </div>
          <div className='bb-row flex-wrap'>
            <span className='min-w-0 flex-1'>Month starts on</span>
            <span className='text-[var(--bb-sub)]'>The 1st</span>
          </div>
          <div className='bb-row bb-row-last flex-wrap'>
            <span className='min-w-0 flex-1'>Period used across the app</span>
            <span className='text-[var(--bb-sub)]'>Calendar month</span>
          </div>
        </div>
        <p className='mt-2 text-[12px] text-[var(--bb-dim)]'>
          These are fixed for now. Making them editable is a follow-up.
        </p>
      </section>

      <section className='flex flex-col gap-4'>
        <div className='bb-kicker'>Household &amp; profile</div>
        <Suspense fallback={<HouseholdSkeleton />}>
          <HouseHold />
        </Suspense>
        <Suspense fallback={<ProfileSkeleton />}>
          <Profile />
        </Suspense>
      </section>

      <section>
        <div className='bb-kicker mb-3'>Danger zone</div>
        <div className='bb-card flex flex-col gap-3 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-6 sm:py-5'>
          <p className='text-[13px] text-[var(--bb-sub)] sm:min-w-[220px] sm:flex-1'>
            Resetting clears the envelope plan for the selected month. Accounts
            stay as they are.
          </p>
          <ResetBudgetButton month={month} />
          <LogoutButton />
        </div>
      </section>

      <div className='flex items-center gap-3.5 border-t border-[var(--bb-line)] pt-4'>
        <span className='text-[12.5px] text-[var(--bb-dim)]'>
          Color themes are saved to your account. Light, dark, and navigation
          stay on this device.
        </span>
      </div>
    </div>
  );
}

async function Connections() {
  const { accounts } = await getAccounts();

  return (
    <div className='bb-card px-4 pt-2 pb-4 sm:px-[22px]'>
      {accounts.length === 0 ? (
        <p className='py-6 text-[13.5px] text-[var(--bb-sub)]'>
          No accounts yet.
        </p>
      ) : (
        accounts.map((account) => (
          <div
            key={account.id}
            className='bb-row'
          >
            <Icon
              name={
                account.purpose === 'discretionary_spend' ? 'wallet' : 'bank'
              }
              size={19}
              className='flex-none'
              color='var(--bb-text)'
            />
            <span
              className='min-w-0 flex-1 truncate'
              title={
                account.institution
                  ? `${account.institution} — ${account.name}`
                  : account.name
              }
            >
              {account.institution
                ? `${account.institution} — ${account.name}`
                : account.name}
            </span>
            <span className='hidden text-[12.5px] text-[var(--bb-dim)] sm:inline'>
              {account.purpose.replaceAll('_', ' ')}
            </span>
            <Link
              href='/accounts'
              className='shrink-0 whitespace-nowrap'
            >
              Manage
            </Link>
          </div>
        ))
      )}
      <div className='flex flex-wrap items-center gap-2.5 pt-4'>
        <Link
          href='/accounts'
          className='bb-ghost'
        >
          <Icon
            name='plus'
            size={15}
          />
          Manage accounts
        </Link>
      </div>
    </div>
  );
}
