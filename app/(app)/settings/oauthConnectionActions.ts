'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { revokeOAuthConnection } from '@/lib/oauth/store';

export async function revokeOAuthConnectionAction(connectionId: string) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) return { ok: false as const, error: 'Sign in again.' };
  try {
    const revoked = await revokeOAuthConnection(
      connectionId,
      currentUser.id,
      currentUser.household_id,
    );
    if (!revoked) return { ok: false as const, error: 'That connection is not yours.' };
    revalidatePath('/settings');
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: 'Could not revoke this connection.' };
  }
}