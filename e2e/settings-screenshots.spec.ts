import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { signInViaMagicLink } from './helpers/auth';
import { markOnboardingCompleteWhenReady } from './helpers/onboarding-db';

const variant = process.env.SETTINGS_SCREENSHOT_VARIANT;

const artifactRoot =
  process.env.SETTINGS_SCREENSHOT_DIR ?? path.join('test-results', 'settings-screenshots');

for (const { label, width, height } of [
  { label: 'desktop', width: 1280, height: 900 },
  { label: 'mobile', width: 390, height: 844 },
]) {
  test(`settings screenshots (${label})`, async ({ page }) => {
    test.skip(
      !process.env.CI || (variant !== 'before' && variant !== 'after'),
      'SETTINGS_SCREENSHOT_VARIANT required in CI',
    );

    await page.setViewportSize({ width, height });
    const email = `e2e-settings-${variant}-${label}-${randomUUID()}@example.test`;
    await signInViaMagicLink(page, email);
    await markOnboardingCompleteWhenReady(email);
    await page.goto('/settings');
    await page.getByRole('heading', { level: 1, name: /Settings|Appearance/ }).waitFor({
      timeout: 20_000,
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.screenshot({
      path: path.join(artifactRoot, `settings-${variant}-${label}.png`),
      fullPage: true,
    });
    await expect(page.getByText('bb-card panel')).toHaveCount(0);
  });
}