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
import { PreferencesPanel } from './components/PreferencesPanel';
import { SettingsSection, SettingsCard } from './components/SettingsSection';

const settingsDocLink =
  'text-[var(--bb-text)] underline decoration-[var(--bb-line)] underline-offset-2 transition-colors hover:decoration-[var(--bb-text)]';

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
    <div className='flex flex-col gap-8'>
      <header className='flex flex-col gap-1.5'>
        <span className='bb-kicker'>Account</span>
        <h1 className='bb-title'>Settings</h1>
        <p className='max-w-[58ch] text-[14px] leading-relaxed text-[var(--bb-sub)]'>
          Appearance, connections, agent access, and your household profile. Most changes apply
          immediately.
        </p>
      </header>

      <SettingsSection
        kicker='Appearance'
        title='Look and navigation'
        description='Theme and layout stay on this device. They do not sync to other browsers.'
      >
        <AppearanceSettings navMode={navMode} />
      </SettingsSection>

      <SettingsSection
        kicker='Preferences'
        title='Household defaults'
        description='Read-only for now — every screen uses these rules.'
      >
        <PreferencesPanel />
      </SettingsSection>

      <SettingsSection
        kicker='Connections'
        title='Linked accounts'
        description='Cash and card accounts you import or connect for transactions.'
      >
        <Suspense fallback={<ConnectionsSkeleton />}>
          <Connections />
        </Suspense>
      </SettingsSection>

      <SettingsSection
        id='agents'
        kicker='Agents'
        title='Connected agents'
        description='OAuth connections for Claude, ChatGPT, and similar. Revoking removes MCP access and invalidates tokens.'
      >
        <Suspense
          fallback={
            <div
              aria-hidden
              className='bb-card h-20'
            />
          }
        >
          <ConnectedAgentsSection />
        </Suspense>
      </SettingsSection>

      <SettingsSection
        id='api'
        kicker='API'
        title='API keys'
        description={
          <>
            Scoped keys for your agent to read and update this household. Copy a key when you create
            it — it is not shown again.{' '}
            <Link
              href='/onboarding?mode=connect'
              className={settingsDocLink}
            >
              In-app setup
            </Link>{' '}
            ·{' '}
            <Link
              href='/docs'
              className={settingsDocLink}
            >
              Connect guide
            </Link>{' '}
            ·{' '}
            <Link
              href='/activity'
              className={settingsDocLink}
            >
              Activity
            </Link>{' '}
            ·{' '}
            <Link
              href='/docs/api'
              className={settingsDocLink}
            >
              API reference
            </Link>
          </>
        }
      >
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
      </SettingsSection>

      <SettingsSection
        kicker='Household'
        title='Members and profile'
        description='Who shares this budget and how you appear on transactions.'
        className='gap-4'
      >
        <Suspense fallback={<HouseholdSkeleton />}>
          <HouseHold />
        </Suspense>
        <Suspense fallback={<ProfileSkeleton />}>
          <Profile />
        </Suspense>
      </SettingsSection>

      <SettingsSection
        kicker='More'
        title='Import, help, and site'
        description='These used to live in the account menu on the top bar.'
      >
        <SettingsCard className='flex flex-col gap-0 pt-2'>
          <div className='bb-row flex-wrap'>
            <span className='min-w-0 flex-1 font-semibold'>Import transactions</span>
            <Link
              href='/transactions/import'
              className='bb-settings-link shrink-0'
            >
              Import CSV
            </Link>
          </div>
          <div className='bb-row flex-wrap'>
            <span className='min-w-0 flex-1 font-semibold'>Help center</span>
            <Link
              href='/help'
              className='bb-settings-link shrink-0'
            >
              Browse help
            </Link>
          </div>
          <div className='bb-row bb-row-last flex-wrap'>
            <span className='min-w-0 flex-1 font-semibold'>Marketing site</span>
            <Link
              href='/welcome'
              className='bb-settings-link shrink-0'
            >
              Welcome page
            </Link>
          </div>
        </SettingsCard>
      </SettingsSection>

      <SettingsSection
        kicker='Danger zone'
        title='Reset or sign out'
      >
        <SettingsCard className='flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center'>
          <p className='min-w-0 flex-1 text-[13.5px] leading-relaxed text-[var(--bb-sub)]'>
            Resetting clears the envelope plan for the selected month. Accounts and transactions stay
            as they are.
          </p>
          <div className='flex flex-wrap gap-2.5'>
            <ResetBudgetButton month={month} />
            <LogoutButton />
          </div>
        </SettingsCard>
      </SettingsSection>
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
    <SettingsCard className='pt-2'>
      {accounts.length === 0 ? (
        <p className='py-5 text-[13.5px] text-[var(--bb-sub)]'>No accounts yet.</p>
      ) : (
        accounts.map((account, index) => (
          <div
            key={account.id}
            className={
              index === accounts.length - 1
                ? 'bb-row bb-row-last flex-wrap'
                : 'bb-row flex-wrap'
            }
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
            <span className='hidden text-[12.5px] capitalize text-[var(--bb-dim)] sm:inline'>
              {account.purpose.replaceAll('_', ' ')}
            </span>
            <Link
              href='/accounts'
              className='bb-settings-link shrink-0 whitespace-nowrap'
            >
              Manage
            </Link>
          </div>
        ))
      )}
      <div className='flex flex-wrap items-center gap-2.5 border-t border-[var(--bb-line-2)] pt-4'>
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
    </SettingsCard>
  );
}