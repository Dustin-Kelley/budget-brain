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
