import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium, devices } from '@playwright/test';
import { signInViaMagicLink } from '../e2e/helpers/auth';
import { markOnboardingCompleteWhenReady } from '../e2e/helpers/onboarding-db';

const outDir = process.env.SCREENSHOT_OUT_DIR ?? path.join(process.cwd(), 'artifacts', 'settings-screenshots');
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';
const variant = process.env.SETTINGS_SCREENSHOT_VARIANT;

if (variant !== 'before' && variant !== 'after') {
  console.error('Set SETTINGS_SCREENSHOT_VARIANT=before|after');
  process.exit(1);
}

async function capture() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const email = `e2e-screenshot-${randomUUID()}@example.test`;

  for (const [suffix, mobile] of [
    ['desktop', false],
    ['mobile', true],
  ] as const) {
    const context = await browser.newContext(
      mobile
        ? { ...devices['iPhone 14'], baseURL }
        : { baseURL, viewport: { width: 1280, height: 900 } },
    );
    const page = await context.newPage();
    await signInViaMagicLink(page, email);
    await markOnboardingCompleteWhenReady(email);
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 20_000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.waitForTimeout(500);
    const file = path.join(outDir, `settings-${variant}-${suffix}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log('wrote', file);
    await context.close();
  }

  await browser.close();
}

await capture();