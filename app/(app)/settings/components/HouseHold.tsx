import { Crown, Mail, UserMinus, UserPlus } from 'lucide-react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { PersonAvatar } from '@/components/bb/PersonAvatar';
import { getHouseHoldById } from '../queries/getHouseHoldById';
import { SettingsCard, SettingsCardIntro } from './SettingsSection';

export async function HouseHold() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) {
    redirect('/welcome');
  }
  const { household, householdError } = await getHouseHoldById({
    householdId: currentUser.household_id,
  });
  if (householdError || !household) {
    return (
      <SettingsCard>
        <SettingsCardIntro
          title='Household members'
          description='Could not load members right now.'
        />
      </SettingsCard>
    );
  }

  return (
    <SettingsCard>
      <div className='mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <SettingsCardIntro
          className='mb-0'
          title='Household members'
          description='Everyone who shares this budget.'
        />
        <button
          type='button'
          className='bb-solid w-full sm:w-auto'
        >
          <UserPlus className='size-4' />
          Add member
        </button>
      </div>
      <div className='flex flex-col divide-y divide-[var(--bb-line-2)]'>
        {household.users.map((user) => {
          const isOwner = user.id === currentUser.id;
          return (
            <div
              key={user.id}
              className='flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between'
            >
              <div className='flex min-w-0 items-start gap-3'>
                <PersonAvatar
                  firstName={user.first_name}
                  lastName={user.last_name}
                  email={user.email}
                  imageUrl={user.avatar_url}
                  className='size-10 text-[12px]'
                />
                <div className='flex min-w-0 flex-col gap-1'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <p className='line-clamp-2 min-w-0 text-[14px] font-medium text-[var(--bb-text)]'>
                      {user.first_name} {user.last_name}
                    </p>
                    {isOwner ? (
                      <span className='bb-settings-pill inline-flex items-center gap-1'>
                        <Crown className='size-3' />
                        You
                      </span>
                    ) : null}
                  </div>
                  <MailRow email={user.email} />
                </div>
              </div>
              {user.id !== currentUser.id ? (
                <button
                  type='button'
                  className='bb-ghost w-full sm:w-auto'
                >
                  <UserMinus className='size-4' />
                  Remove
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </SettingsCard>
  );
}

function MailRow({ email }: { email: string | null }) {
  if (!email) return null;
  return (
    <div className='flex min-w-0 items-start gap-1.5 text-[12.5px] text-[var(--bb-dim)]'>
      <Mail
        className='mt-0.5 size-3 shrink-0'
        aria-hidden
      />
      <span
        className='min-w-0 break-all'
        title={email}
      >
        {email}
      </span>
    </div>
  );
}
