'use server';

import { createClient } from '@/utils/supabase/server';
import {
  AVATAR_BUCKET,
  isOwnAvatarStoragePath,
  normalizeHttpUrl,
  publicAvatarStorageUrl,
  isValidStoredAvatarUrl,
} from '@/lib/avatar';
import { revalidateAuthenticatedApp } from '@/app/mutations/revalidateAppPaths';
import { revalidatePath } from 'next/cache';

export type AvatarActionResult =
  | { ok: true }
  | { ok: false; message: string };

export async function confirmAvatarUpload(
  storagePath: string,
): Promise<AvatarActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sign in to update your photo.' };
  if (!isOwnAvatarStoragePath(user.id, storagePath)) {
    return { ok: false, message: 'That upload path is not allowed.' };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) {
    return { ok: false, message: 'Storage is not configured.' };
  }
  const avatarUrl = publicAvatarStorageUrl(baseUrl, storagePath);
  if (!isValidStoredAvatarUrl(avatarUrl, user.id, baseUrl)) {
    return { ok: false, message: 'That photo URL is not allowed.' };
  }

  const { data: current } = await supabase
    .from('users')
    .select('avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  const { error } = await supabase
    .from('users')
    .update({ avatar_url: avatarUrl })
    .eq('id', user.id);

  if (error) {
    console.error('confirmAvatarUpload:', error);
    return { ok: false, message: 'Could not save your photo.' };
  }

  await pruneOldAvatarObject(supabase, user.id, avatarUrl, current?.avatar_url);

  revalidateAuthenticatedApp();
  revalidatePath('/settings');
  return { ok: true };
}

export async function removeAvatar(): Promise<AvatarActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Sign in to update your photo.' };

  const { data: current } = await supabase
    .from('users')
    .select('avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  const { error } = await supabase
    .from('users')
    .update({ avatar_url: null })
    .eq('id', user.id);

  if (error) {
    console.error('removeAvatar:', error);
    return { ok: false, message: 'Could not remove your photo.' };
  }

  if (current?.avatar_url) {
    const path = storagePathFromPublicUrl(current.avatar_url, user.id);
    if (path) {
      await removeAvatarObjects(supabase, path);
    }
  }

  revalidateAuthenticatedApp();
  revalidatePath('/settings');
  return { ok: true };
}

async function pruneOldAvatarObject(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  nextUrl: string,
  previousUrl: string | null | undefined,
) {
  const previous = normalizeHttpUrl(previousUrl ?? null);
  if (!previous || previous === nextUrl) return;
  const path = storagePathFromPublicUrl(previous, userId);
  if (!path) return;
  await removeAvatarObjects(supabase, path);
}

async function removeAvatarObjects(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
) {
  const { data, error } = await supabase.storage.from(AVATAR_BUCKET).remove([
    path,
  ]);
  if (error) {
    console.error('avatar storage remove:', error);
    return;
  }
  if (!data || data.length === 0) {
    console.error('avatar storage remove: no objects deleted for', path);
  }
}

function storagePathFromPublicUrl(url: string, userId: string) {
  const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  const path = url.slice(index + marker.length);
  if (!isOwnAvatarStoragePath(userId, path)) return null;
  return path;
}