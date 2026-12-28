'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { revokeOAuthConnection } from '@/lib/oauth/store';

export async function revokeOAuthConnectionAction(connectionId: string) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) return { ok: false as const, error: 'Sign in again.' };
  try {
    await revokeOAuthConnection(connectionId, currentUser.id);
    revalidatePath('/settings');
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: 'Could not revoke this connection.' };
  }
}