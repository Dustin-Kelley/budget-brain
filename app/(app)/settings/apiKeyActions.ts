'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { buildApiKey } from '@/lib/api/keys';
import type { ApiScope } from '@/lib/api/scopes';

export type CreatedApiKey = {
  id: string;
  token: string;
  prefix: string;
  label: string;
  scopes: ApiScope[];
};

export type ApiKeyActionResult =
  | { ok: true; key?: CreatedApiKey }
  | { ok: false; error: string; missing?: boolean };

function missingTable(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  if (!message.includes('api_keys')) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    message.includes('does not exist') ||
    message.includes('schema cache')
  );
}

export async function createApiKeyAction(
  label: string,
  scopes: string[],
): Promise<ApiKeyActionResult> {
  const built = buildApiKey(label, scopes);
  if (!built.ok) return { ok: false, error: built.error };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sign in to create a key.' };

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('household_id')
    .eq('id', user.id)
    .single();
  if (profileError || !profile.household_id) {
    return { ok: false, error: 'This account is not in a household.' };
  }
  const householdId = profile.household_id;

  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      user_id: user.id,
      household_id: householdId,
      label: built.key.label,
      key_hash: built.key.hash,
      key_prefix: built.key.prefix,
      scopes: built.key.scopes,
    })
    .select('id')
    .single();

  if (error) {
    if (missingTable(error)) {
      return {
        ok: false,
        missing: true,
        error: 'API keys show up after the database update is applied.',
      };
    }
    return { ok: false, error: 'Could not create that key.' };
  }

  revalidatePath('/settings');
  return {
    ok: true,
    key: {
      id: data.id,
      token: built.key.token,
      prefix: built.key.prefix,
      label: built.key.label,
      scopes: built.key.scopes,
    },
  };
}

export async function revokeApiKeyAction(id: string): Promise<ApiKeyActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id)
    .is('revoked_at', null)
    .select('id')
    .maybeSingle();

  if (error) {
    if (missingTable(error)) {
      return {
        ok: false,
        missing: true,
        error: 'API keys show up after the database update is applied.',
      };
    }
    return { ok: false, error: 'Could not revoke that key.' };
  }
  if (!data) return { ok: false, error: 'That key is already revoked.' };

  revalidatePath('/settings');
  return { ok: true };
}
