import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { UserMinus, UserPlus, Mail, Crown } from 'lucide-react';
import React from 'react';
import { getHouseHoldById } from '../queries/getHouseHoldById';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { redirect } from 'next/navigation';
import { PersonAvatar } from '@/components/bb/PersonAvatar';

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
      <Card>
        <CardHeader>
          <CardTitle>Household Members</CardTitle>
          <CardDescription>Error loading household members</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <CardTitle>Household Members</CardTitle>
            <CardDescription>Manage members of your household</CardDescription>
          </div>
          <Button className='w-full sm:w-auto'>
            <UserPlus className='mr-2 h-4 w-4' />
            Add Member
          </Button>
        </div>
      </CardHeader> 
      <CardContent>
        <div className='flex flex-col gap-4'>
          {household.users.map((user, index) => {
            const isOwner = user.id === currentUser.id;
            return (
              <div key={user.id}>
                <div className='flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-start sm:justify-between'>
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
                        <h3 className='line-clamp-2 min-w-0 font-medium break-words'>
                          {user.first_name} {user.last_name}
                        </h3>
                        {isOwner && (
                          <Badge className='shrink-0 whitespace-nowrap text-xs'>
                            <Crown className=' h-3 w-3' />
                            You
                          </Badge>
                        )}
                      </div>
                      <div className='flex min-w-0 items-start gap-1 text-sm text-muted-foreground'>
                        <Mail className='mt-0.5 h-3 w-3 shrink-0' />
                        <span
                          className='min-w-0 break-all'
                          title={user.email ?? undefined}
                        >
                          {user.email}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    {user.id !== currentUser.id && (
                      <Button
                        variant='outline'
                        size='sm'
                      >
                        <UserMinus className='mr-2 h-4 w-4' />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
                {index < household.users.length - 1 && <Separator />}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
