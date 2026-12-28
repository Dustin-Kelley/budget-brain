import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test as setup } from '@playwright/test';
import { completeOnboardingViaUi, signInViaMagicLink } from './helpers/auth';

const authFile = path.join(__dirname, '.auth', 'user.json');

setup('authenticate test user', async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.test`;
  await signInViaMagicLink(page, email);
  await completeOnboardingViaUi(page);
  await page.context().storageState({ path: authFile });
});