'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { normalizeScopes } from '@/lib/api/scopes';
import { randomToken } from '@/lib/oauth/crypto';
import {
  getOAuthClientByClientId,
  redirectUriAllowed,
  storeAuthorizationCode,
} from '@/lib/oauth/store';

export async function approveOAuthConsent(formData: FormData) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) {
    return { ok: false as const, error: 'Sign in to approve access.' };
  }

  const clientId = String(formData.get('client_id') ?? '');
  const redirectUri = String(formData.get('redirect_uri') ?? '');
  const scopeRaw = String(formData.get('scope') ?? '');
  const state = String(formData.get('state') ?? '');
  const codeChallenge = String(formData.get('code_challenge') ?? '');
  const codeChallengeMethod = String(formData.get('code_challenge_method') ?? '');

  const client = await getOAuthClientByClientId(clientId);
  if (!client || !redirectUriAllowed(client, redirectUri)) {
    return { ok: false as const, error: 'Unknown client.' };
  }
  const scopes = normalizeScopes(scopeRaw.split(' ').filter(Boolean));
  if (!scopes || codeChallengeMethod !== 'S256' || !codeChallenge) {
    return { ok: false as const, error: 'Invalid request.' };
  }

  const code = randomToken('bb_code_');
  await storeAuthorizationCode({
    code,
    client,
    userId: currentUser.id,
    householdId: currentUser.household_id,
    redirectUri,
    scopes,
    codeChallenge,
    codeChallengeMethod,
  });

  const target = new URL(redirectUri);
  target.searchParams.set('code', code);
  if (state) target.searchParams.set('state', state);
  redirect(target.toString());
}

export async function denyOAuthConsent(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const redirectUri = String(formData.get('redirect_uri') ?? '');
  const state = String(formData.get('state') ?? '');
  const client = await getOAuthClientByClientId(clientId);
  if (!client || !redirectUriAllowed(client, redirectUri)) {
    redirect('/settings');
  }
  const target = new URL(redirectUri);
  target.searchParams.set('error', 'access_denied');
  if (state) target.searchParams.set('state', state);
  redirect(target.toString());
}