import { mkdir } from 'node:fs/promises';
import { chromium, devices } from 'playwright';

const base = process.env.PREVIEW_BASE_URL ?? 'http://localhost:3000';
const outDir = '/opt/cursor/artifacts';

async function shot(page, name, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto(`${base}/oauth/connect-preview`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${name}`, fullPage: true });
}

const browser = await chromium.launch();
const page = await browser.newPage();

await mkdir(outDir, { recursive: true });

await shot(page, 'oauth-consent-verified-desktop.png', 1280, 900);

const verifiedCard = page.locator('section').filter({ hasText: 'Verified (Cursor)' });
await verifiedCard.screenshot({ path: `${outDir}/oauth-consent-verified-card-desktop.png` });

const unknownCard = page.locator('section').filter({ hasText: 'Unverified host' });
await unknownCard.screenshot({ path: `${outDir}/oauth-consent-unverified-card-desktop.png` });

const loginCard = page.locator('section').filter({ hasText: 'Login with OAuth context' });
await loginCard.screenshot({ path: `${outDir}/oauth-login-context-desktop.png` });

await browser.close();

const mobileBrowser = await chromium.launch();
const mobileContext = await mobileBrowser.newContext({ ...devices['iPhone 14'] });
const mobilePage = await mobileContext.newPage();
await mobilePage.goto(`${base}/oauth/connect-preview`, { waitUntil: 'networkidle' });
await mobilePage.waitForTimeout(400);
await mobilePage
  .locator('section')
  .filter({ hasText: 'Verified (Cursor)' })
  .screenshot({ path: `${outDir}/oauth-consent-verified-mobile.png` });
await mobilePage
  .locator('section')
  .filter({ hasText: 'Unverified host' })
  .screenshot({ path: `${outDir}/oauth-consent-unverified-mobile.png` });
await mobilePage
  .locator('section')
  .filter({ hasText: 'Login with OAuth context' })
  .screenshot({ path: `${outDir}/oauth-login-context-mobile.png` });
await mobileBrowser.close();
console.log('Saved OAuth UI screenshots to', outDir);