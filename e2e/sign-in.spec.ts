import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { signInViaMagicLink } from './helpers/auth';

test('signs in with email OTP via local Mailpit magic link', async ({ page }) => {
  const email = `e2e-sign-in-${randomUUID()}@example.test`;
  await signInViaMagicLink(page, email);
  await page.goto('/onboarding');
  await expect(page.getByRole('button', { name: 'Skip for now' })).toBeVisible({
    timeout: 20_000,
  });
});