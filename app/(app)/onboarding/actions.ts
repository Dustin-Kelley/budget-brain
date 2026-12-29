'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { ensureBudgetDefaults } from '@/app/mutations/ensureBudgetDefaults';
import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { parseMonthParam, toMonthParam } from '@/lib/budget/month';
import { BUDGET_CALENDAR_TIME_ZONE, calendarMonthInTimeZone } from '@/lib/budget/projection';
import { cookies } from 'next/headers';

import { createClient } from '@/utils/supabase/server';
import { createApiKeyAction } from '@/app/(app)/settings/apiKeyActions';
import { DEFAULT_API_SCOPES } from '@/lib/api/scopes';
import {
  ONBOARDING_DONE_COOKIE,
  onboardingDoneCookieOptions,
  onboardingDoneCookieValue,
} from '@/lib/onboarding/onboardingCookie';

export type StarterEnvelope = {
  lineItemId: string;
  name: string;
  groupName: string;
  planned: number;
};

export async function saveOnboardingHousehold(name: string) {
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    return { ok: false as const, error: 'Name your household (2–80 characters).' };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc('update_current_household_name', {
    household_name: trimmed,
  });
  if (error) return { ok: false as const, error: 'Could not save that name.' };
  revalidatePath('/onboarding');
  return { ok: true as const };
}

export async function loadOnboardingStarterMonth() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) redirect('/login');

  const now = calendarMonthInTimeZone(new Date(), BUDGET_CALENDAR_TIME_ZONE);
  const monthParam = toMonthParam(now.month, now.year);
  await ensureBudgetDefaults(monthParam);

  const supabase = await createClient();
  const { data: categories } = await supabase
    .from('categories')
    .select('id, name')
    .eq('household_id', currentUser.household_id)
    .eq('month', now.month)
    .eq('year', now.year)
    .order('created_at', { ascending: true });

  const categoryIds = (categories ?? []).map((c) => c.id);
  const { data: items } = await supabase
    .from('line_items')
    .select('id, name, planned_amount, category_id')
    .in('category_id', categoryIds.length ? categoryIds : ['00000000-0000-0000-0000-000000000000']);

  const catById = new Map((categories ?? []).map((c) => [c.id, c.name ?? 'Group']));
  const envelopes: StarterEnvelope[] = (items ?? []).map((item) => ({
    lineItemId: item.id,
    name: item.name?.trim() || 'Item',
    groupName: catById.get(item.category_id) ?? 'Group',
    planned: Number(item.planned_amount ?? 0),
  }));

  const picks = ['Groceries', 'Rent / mortgage', 'Gas', 'Emergency fund', 'Utilities'];
  const highlighted = envelopes.filter((row) => picks.some((p) => row.name.includes(p)));
  const starter = highlighted.length >= 3 ? highlighted : envelopes.slice(0, 6);

  return { monthParam, envelopes: starter };
}

export async function saveOnboardingBudget(input: {
  monthParam: string;
  incomeName: string;
  incomeAmount: number;
  envelopes: { lineItemId: string; planned: number }[];
}) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) return { ok: false as const, error: 'Sign in again.' };

  if (!Number.isFinite(input.incomeAmount) || input.incomeAmount <= 0) {
    return { ok: false as const, error: 'Enter your expected monthly income.' };
  }

  const supabase = await createClient();
  const parsed = parseMonthParam(input.monthParam);
  if (!parsed) return { ok: false as const, error: 'That month is not valid.' };
  const { monthNumber, year } = parsed;

  const incomeName = input.incomeName.trim() || 'Paycheck';
  const { data: existingIncome } = await supabase
    .from('income')
    .select('id')
    .eq('household_id', currentUser.household_id)
    .eq('month', monthNumber)
    .eq('year', year);

  if (existingIncome?.length) {
    const { error: incomeError } = await supabase
      .from('income')
      .update({ name: incomeName, amount: input.incomeAmount })
      .eq('id', existingIncome[0].id);
    if (incomeError) {
      return { ok: false as const, error: 'Could not save income.' };
    }
  } else {
    const { error: incomeError } = await supabase.from('income').insert({
      name: incomeName,
      amount: input.incomeAmount,
      household_id: currentUser.household_id,
      month: monthNumber,
      year,
      created_by: currentUser.id,
    });
    if (incomeError) {
      return { ok: false as const, error: 'Could not save income.' };
    }
  }

  for (const envelope of input.envelopes) {
    if (!Number.isFinite(envelope.planned) || envelope.planned < 0) continue;
    await supabase
      .from('line_items')
      .update({ planned_amount: envelope.planned })
      .eq('id', envelope.lineItemId);
  }

  revalidateBudgetViews();
  return { ok: true as const };
}

export async function createOnboardingApiKey() {
  return createApiKeyAction('My agent', DEFAULT_API_SCOPES);
}

export async function completeOnboarding(input: { skippedConnect?: boolean }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: 'Sign in again.' };

  const { error } = await supabase
    .from('users')
    .update({
      onboarding_completed_at: new Date().toISOString(),
      onboarding_skipped_connect: Boolean(input.skippedConnect),
    })
    .eq('id', user.id);

  if (error) {
    const message = error.message ?? '';
    const permission =
      error.code === '42501' || message.toLowerCase().includes('permission denied');
    if (permission) {
      return {
        ok: false as const,
        error:
          'Could not save onboarding progress. Apply migration 20261229140000_onboarding_profile_grant.sql (and 20261228180000_activity_onboarding.sql if needed) on your Supabase project.',
      };
    }
    if (
      message.includes('onboarding_completed_at') ||
      message.includes('onboarding_skipped_connect')
    ) {
      return {
        ok: false as const,
        error: 'Onboarding needs a database update. Apply the latest Supabase migrations.',
      };
    }
    return { ok: false as const, error: 'Could not finish onboarding. Try again in a moment.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(
    ONBOARDING_DONE_COOKIE,
    onboardingDoneCookieValue(user.id),
    onboardingDoneCookieOptions(),
  );

  revalidatePath('/', 'layout');
  redirect('/');
}

export async function loadOnboardingJoinerHint() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) return { joiningMember: false as const };

  const supabase = await createClient();
  const { count, error } = await supabase
    .from('users')
    .select('id', { count: 'exact', head: true })
    .eq('household_id', currentUser.household_id);

  if (error) return { joiningMember: false as const };
  return { joiningMember: (count ?? 0) > 1 };
}

export async function checkFirstAgentActivity(sinceIso: string) {
  const { currentUser } = await getCurrentUser();
  if (!currentUser) return { found: false as const };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('household_activity')
    .select('id, summary, created_at, actor_api_key_label')
    .eq('household_id', currentUser.household_id)
    .eq('actor_type', 'agent')
    .gt('created_at', sinceIso)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return { found: false as const };
  return {
    found: true as const,
    summary: data.summary,
    label: data.actor_api_key_label,
    at: data.created_at,
  };
}