import { test, expect } from '@playwright/test';

test.describe('public pages', () => {
  test('landing page loads', async ({ page }) => {
    await page.goto('/welcome');
    await expect(
      page.getByRole('heading', {
        name: /your ai\. your budget\./i,
      }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  });

  test('security page loads', async ({ page }) => {
    await page.goto('/security');
    await expect(page.getByRole('heading', { name: 'Security', exact: true })).toBeVisible();
  });

  test('help center loads', async ({ page }) => {
    await page.goto('/help');
    await expect(page.getByRole('heading', { name: 'Help center' })).toBeVisible();
  });

  test('changelog loads without sign-in', async ({ page }) => {
    await page.goto('/changelog');
    await expect(page.getByRole('heading', { name: 'Changelog', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Version 1.2.0' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Changelog' }).first()).toBeVisible();
  });
});