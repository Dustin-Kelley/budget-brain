import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getAuthUser } from '@/app/queries/getAuthUser';
import { getHouseHoldById } from '../queries/getHouseHoldById';
import { avatarUrlFromMetadata, resolveUserAvatarUrl } from '@/lib/avatar';
import { ProfileAvatarUpload } from './ProfileAvatarUpload';

export async function Profile() {
  const { currentUser } = await getCurrentUser();
  const [{ user }, householdLoad] = await Promise.all([
    getAuthUser(),
    (async () => {
      if (!currentUser?.household_id) return { household: null };
      return getHouseHoldById({ householdId: currentUser.household_id });
    })(),
  ]);

  const firstName = currentUser?.first_name ?? null;
  const lastName = currentUser?.last_name ?? null;
  const email = currentUser?.email ?? user.email ?? null;
  const storedAvatarUrl = currentUser?.avatar_url ?? null;
  const oauthDisplayUrl = avatarUrlFromMetadata(user.user_metadata);
  const displayAvatarUrl = resolveUserAvatarUrl(
    storedAvatarUrl,
    user.user_metadata,
    currentUser?.id,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );

  const householdName =
    householdLoad.household?.name?.trim() || 'Your household';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>
          Your photo and account details. Household members see your picture on
          transactions you enter.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        {currentUser?.id ? (
          <ProfileAvatarUpload
            userId={currentUser.id}
            firstName={firstName}
            lastName={lastName}
            email={email}
            storedAvatarUrl={storedAvatarUrl}
            initialDisplayUrl={displayAvatarUrl}
            oauthDisplayUrl={oauthDisplayUrl}
          />
        ) : null}
        <div className='grid gap-4'>
          <div className='grid gap-2'>
            <Label htmlFor='name'>Name</Label>
            <Input
              id='name'
              value={[firstName, lastName].filter(Boolean).join(' ') || ''}
              readOnly
              disabled
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='email'>Email</Label>
            <Input
              id='email'
              value={email ?? ''}
              readOnly
              disabled
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='household'>Household</Label>
            <Input
              id='household'
              value={householdName}
              disabled
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}