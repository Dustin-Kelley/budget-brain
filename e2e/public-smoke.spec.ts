import { test, expect } from '@playwright/test';

test.describe('public pages', () => {
  test('landing page loads', async ({ page }) => {
    await page.goto('/welcome');
    await expect(
      page.getByRole('heading', {
        name: /budgeting system your agent can actually use/i,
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
});