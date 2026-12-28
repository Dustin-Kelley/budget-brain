import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test as setup } from '@playwright/test';
import { signInViaMagicLink } from './helpers/auth';
import { markOnboardingCompleteWhenReady } from './helpers/onboarding-db';

const authFile = path.join(__dirname, '.auth', 'user.json');

setup('authenticate test user', async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.test`;
  await signInViaMagicLink(page, email);
  await markOnboardingCompleteWhenReady(email);
  await page.goto('/');
  await page.waitForURL((url) => url.pathname === '/', { timeout: 20_000 });
  await page.context().storageState({ path: authFile });
});