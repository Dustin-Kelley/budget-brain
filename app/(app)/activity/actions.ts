'use server';

import { revalidatePath } from 'next/cache';

import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { undoHouseholdActivity } from '@/lib/activity/undo';
import { withUser } from '@/lib/api/db';
import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';

export async function undoActivityAction(activityId: string) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.id) return { ok: false as const, error: 'Sign in again.' };

  try {
    const result = await withUser(currentUser.id, (db) =>
      undoHouseholdActivity(db, activityId),
    );
    if (result.status >= 400) {
      const body = result.body as { detail?: string };
      return { ok: false as const, error: body.detail ?? 'Could not undo that change.' };
    }
    revalidateBudgetViews();
    revalidatePath('/activity');
    return { ok: true as const };
  } catch (error) {
    console.error(error);
    return { ok: false as const, error: 'Could not undo that change.' };
  }
}