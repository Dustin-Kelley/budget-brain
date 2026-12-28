import { expect, type Page } from '@playwright/test';
import { waitForMagicLink } from './mailpit';

export async function signInViaMagicLink(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Enter verification code' })).toBeVisible({
    timeout: 20_000,
  });

  const link = await waitForMagicLink(email);
  await page.goto(link);
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 });
}

/** New accounts hit /onboarding until onboarding_completed_at is set. */
export async function completeOnboardingViaUi(page: Page) {
  if (!page.url().includes('/onboarding')) {
    await page.goto('/onboarding');
  }
  const skip = page.getByRole('button', { name: 'Skip for now' });
  await expect(skip).toBeVisible({ timeout: 20_000 });
  await skip.click();
  await page.waitForURL((url) => url.pathname === '/', { timeout: 30_000 });
}