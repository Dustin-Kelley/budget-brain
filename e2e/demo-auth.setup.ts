import path from 'node:path';
import { test as setup } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const authFile = path.join(__dirname, '.auth', 'demo.json');

const demoEmail = 'review@budgetbrain.app';
const demoPassword = 'Review123!';

setup('authenticate demo user', async ({ page }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    throw new Error('Missing Supabase env for demo auth setup');
  }

  const supabase = createClient(url, anon);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: demoEmail,
    password: demoPassword,
  });
  if (error || !data.session) {
    throw new Error(error?.message ?? 'Demo sign-in failed');
  }

  const projectRef = new URL(url).hostname.split('.')[0];
  const payload = JSON.stringify({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_at: data.session.expires_at,
    expires_in: data.session.expires_in,
    token_type: 'bearer',
    user: data.user,
  });

  await page.context().addCookies([
    {
      name: `sb-${projectRef}-auth-token`,
      value: payload,
      domain: 'localhost',
      path: '/',
      sameSite: 'Lax',
    },
  ]);

  await page.goto('/');
  await page.waitForURL((u) => u.pathname === '/' || u.pathname === '/onboarding', {
    timeout: 30_000,
  });
  await page.context().storageState({ path: authFile });
});