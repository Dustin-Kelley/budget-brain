import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { signInViaMagicLink } from './helpers/auth';

const artifactRoot =
  process.env.ONBOARDING_SCREENSHOT_DIR ?? path.join('test-results', 'onboarding-screenshots');

const REDACTED_KEY =
  'bb_live_e2e_redacted_00000000000000000000000000000000000000000000';

async function shot(page: import('@playwright/test').Page, label: string, name: string) {
  await page.screenshot({
    path: path.join(artifactRoot, `onboarding-after-${label}-${name}.png`),
    fullPage: true,
  });
}

async function redactApiKeyOnPage(page: import('@playwright/test').Page) {
  const keyEl = page.getByTestId('onboarding-api-key-token');
  await keyEl.evaluate((node, token) => {
    node.textContent = token;
  }, REDACTED_KEY);

  const promptEl = page.getByTestId('onboarding-starter-prompt');
  if ((await promptEl.count()) > 0) {
    await promptEl.evaluate((node, token) => {
      if (node.textContent?.includes('bb_live_')) {
        node.textContent = node.textContent.replace(/bb_live_[A-Za-z0-9_-]+/g, token);
      }
    }, REDACTED_KEY);
  }
}

async function assertApiKeyRedacted(page: import('@playwright/test').Page, rawKey: string) {
  await expect(page.locator('body')).not.toContainText(rawKey);
  await expect(page.getByTestId('onboarding-api-key-token')).toHaveText(REDACTED_KEY);
  await expect(page.getByTestId('onboarding-starter-prompt')).toContainText(REDACTED_KEY);
}

for (const { label, width, height } of [
  { label: 'desktop', width: 1280, height: 800 },
  { label: 'mobile', width: 390, height: 844 },
]) {
  test(`onboarding screenshots (${label})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const email = `e2e-onboarding-shots-${label}-${randomUUID()}@example.test`;
    await signInViaMagicLink(page, email);
    await page.goto('/');
    await expect(page).toHaveURL(/\/onboarding/);

    await shot(page, label, '01-household');
    await page.getByPlaceholder('Kelley family').fill('Screenshot Household');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('heading', { name: 'Rough monthly income' })).toBeVisible();
    await shot(page, label, '02-income');
    await page.getByPlaceholder('5000').fill('5200');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('heading', { name: 'Starter envelopes' })).toBeVisible();
    await shot(page, label, '03-envelopes');
    await page.getByRole('button', { name: 'Save plan' }).click();

    await expect(page.getByRole('heading', { name: 'How months work' })).toBeVisible();
    await shot(page, label, '04-month-tip');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('heading', { name: 'Connect your agent' })).toBeVisible();
    await expect(page.getByText('https://www.budgetbrain.io/api/mcp')).toBeVisible();
    await shot(page, label, '05-connect-mcp');

    await page.getByRole('button', { name: 'Use an API key instead' }).click();
    await page.getByRole('button', { name: 'Create API key' }).click();
    await expect(page.getByRole('button', { name: 'Copy key' })).toBeVisible({
      timeout: 30_000,
    });
    const rawKey = (await page.getByTestId('onboarding-api-key-token').textContent())?.trim();
    expect(rawKey).toBeTruthy();
    await redactApiKeyOnPage(page);
    await assertApiKeyRedacted(page, rawKey!);
    await shot(page, label, '05-connect-api-key');

    await page.getByRole('button', { name: 'Wait for agent activity' }).click();
    await expect(page.getByRole('heading', { name: 'Waiting for your agent' })).toBeVisible();
    await shot(page, label, '06-celebrate');
  });
}