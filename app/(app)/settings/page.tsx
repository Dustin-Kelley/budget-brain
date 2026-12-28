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
import { createClient } from '@/utils/supabase/server';
import { AppearanceSettings } from './components/AppearanceSettings';
import { ApiKeys, type ApiKeyListItem } from './components/ApiKeys';
import {
  ConnectedAgents,
  type ConnectedAgentItem,
} from './components/ConnectedAgents';
import { type ApiScope } from '@/lib/api/scopes';
import { HouseHold } from './components/HouseHold';
import { Profile } from './components/Profile';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const [{ currentUser }, navMode] = await Promise.all([
    getCurrentUser(),
    getNavMode(),
  ]);

  if (!currentUser) redirect('/welcome');

  return (
    <div className='flex max-w-[820px] flex-col gap-[30px]'>
      <div>
        <span className='bb-kicker'>Settings</span>
        <h1 className='bb-title mt-1.5'>Appearance</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          Choose light or dark mode and whether the app navigates from a sidebar
          or a top bar. Each choice applies the moment you tap it.
        </p>
      </div>

      <AppearanceSettings navMode={navMode} />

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

      <section>
        <div className='bb-kicker mb-3'>Connected agents</div>
        <p className='mb-3 text-[13.5px] text-[var(--bb-sub)]'>
          Agents you connected with OAuth (Claude, ChatGPT, and similar). Revoking removes MCP access
          and invalidates tokens.
        </p>
        <Suspense
          fallback={
            <div aria-hidden className='bb-card h-20' />
          }
        >
          <ConnectedAgentsSection />
        </Suspense>
      </section>

      <section>
        <div className='bb-kicker mb-3'>API keys</div>
        <p className='mb-3 text-[13.5px] text-[var(--bb-sub)]'>
          Give your agent (ChatGPT, Claude, Grok, or similar) a scoped key to read
          and update this household. Copy the key when you create it — it is not
          shown again.{' '}
          <Link
            href='/onboarding?mode=connect'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            In-app setup
          </Link>{' '}
          ·{' '}
          <Link
            href='/docs'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            Connect guide
          </Link>{' '}
          ·{' '}
          <Link
            href='/activity'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            Activity
          </Link>{' '}
          ·{' '}
          <Link
            href='/docs/api'
            className='text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 hover:decoration-[var(--bb-text)]'
          >
            API reference
          </Link>
        </p>
        <Suspense
          fallback={
            <div
              aria-hidden
              className='bb-card h-24'
            />
          }
        >
          <ApiKeysSection />
        </Suspense>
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
        <div className='bb-kicker mb-3'>Help</div>
        <div className='bb-card px-4 py-4 sm:px-[22px]'>
          <Link
            href='/help'
            className='bb-row bb-row-last flex items-center gap-3 no-underline hover:bg-transparent'
          >
            <Icon
              name='lightbulb'
              size={19}
              className='flex-none'
              color='var(--bb-text)'
            />
            <span className='min-w-0 flex-1 text-[var(--bb-text)]'>Help center</span>
            <span className='text-[12.5px] text-[var(--bb-dim)]'>Guides &amp; FAQs</span>
          </Link>
        </div>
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
          Light, dark, and navigation stay on this device.
        </span>
      </div>
    </div>
  );
}

async function ApiKeysSection() {
  const supabase = await createClient();
  const filtered = await supabase
    .from('api_keys')
    .select('id, label, key_prefix, scopes, created_at, last_used_at, revoked_at, oauth_connection_id')
    .is('oauth_connection_id', null)
    .order('created_at', { ascending: false });

  let data = filtered.data;
  let error = filtered.error;
  if (error && error.message.toLowerCase().includes('oauth_connection_id')) {
    const fallback = await supabase
      .from('api_keys')
      .select('id, label, key_prefix, scopes, created_at, last_used_at, revoked_at')
      .order('created_at', { ascending: false });
    data =
      fallback.data?.map((row) => ({
        ...row,
        oauth_connection_id: null,
      })) ?? null;
    error = fallback.error;
  }

  if (error) {
    const message = error.message.toLowerCase();
    const unavailable =
      message.includes('api_keys') &&
      (error.code === 'PGRST205' ||
        message.includes('schema cache') ||
        message.includes('does not exist'));
    return (
      <ApiKeys
        keys={[]}
        unavailable={unavailable}
        loadError={unavailable ? null : 'Could not load API keys.'}
      />
    );
  }

  const keys: ApiKeyListItem[] = (data ?? []).map((row) => ({
    id: row.id,
    label: row.label,
    prefix: row.key_prefix,
    scopes: row.scopes,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    revokedAt: row.revoked_at,
  }));

  return (
    <ApiKeys
      keys={keys}
      unavailable={false}
    />
  );
}

async function ConnectedAgentsSection() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('oauth_agent_connections')
    .select('id, client_name, scopes, created_at, last_used_at, revoked_at')
    .is('revoked_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    const message = error.message.toLowerCase();
    const unavailable =
      message.includes('oauth_agent_connections') &&
      (error.code === 'PGRST205' ||
        message.includes('schema cache') ||
        message.includes('does not exist'));
    return <ConnectedAgents connections={[]} unavailable={unavailable} />;
  }

  const connections: ConnectedAgentItem[] = (data ?? []).map((row) => ({
    id: row.id,
    clientName: row.client_name,
    scopes: row.scopes as ApiScope[],
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
  }));

  return <ConnectedAgents connections={connections} unavailable={false} />;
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
