import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { signInViaMagicLink } from './helpers/auth';

const artifactRoot =
  process.env.ONBOARDING_SCREENSHOT_DIR ?? path.join('test-results', 'onboarding-screenshots');

async function walkOnboardingSteps(page: import('@playwright/test').Page, label: string) {
  const shot = async (name: string) => {
    await page.screenshot({
      path: path.join(artifactRoot, `onboarding-${label}-${name}.png`),
      fullPage: true,
    });
  };

  await shot('01-household');
  await page.getByPlaceholder('Kelley family').fill('E2E Household');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByRole('heading', { name: 'Rough monthly income' })).toBeVisible();
  await shot('02-income');
  await page.getByPlaceholder('5000').fill('5200');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByRole('heading', { name: 'Starter envelopes' })).toBeVisible();
  await shot('03-envelopes');
  await page.getByRole('button', { name: 'Save plan' }).click();

  await expect(page.getByRole('heading', { name: 'How months work' })).toBeVisible();
  await shot('04-month-tip');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByRole('heading', { name: 'Connect your agent' })).toBeVisible();
  await expect(page.getByText('https://www.budgetbrain.io/api/mcp')).toBeVisible();
  await shot('05-connect');

  await page.getByRole('button', { name: 'Finish setup' }).click();
  await expect(page).toHaveURL('/', { timeout: 30_000 });
  await shot('06-home');
}

for (const { label, width, height } of [
  { label: 'desktop', width: 1280, height: 800 },
  { label: 'mobile', width: 390, height: 844 },
]) {
  test(`completes onboarding (${label})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const email = `e2e-onboarding-${label}-${randomUUID()}@example.test`;
    await signInViaMagicLink(page, email);
    await page.goto('/');
    await expect(page).toHaveURL(/\/onboarding/);
    await walkOnboardingSteps(page, label);
  });
}