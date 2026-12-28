import { mkdir } from 'node:fs/promises';
import { chromium, devices } from 'playwright';

const base = process.env.PREVIEW_BASE_URL ?? 'http://localhost:3000';
const outDir = '/opt/cursor/artifacts';

async function waitForReadableText(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const pending = [...document.fonts].map((face) => face.load().catch(() => undefined));
    await Promise.all(pending);
  });
  await page.waitForFunction(() => {
    const bodyStyle = getComputedStyle(document.body);
    const probe = document.createElement('span');
    probe.style.cssText =
      'position:absolute;visibility:hidden;white-space:nowrap;' +
      `font:${bodyStyle.fontSize} ${bodyStyle.fontFamily}`;
    document.body.appendChild(probe);
    probe.textContent = 'Allow Cursor to';
    const withSpaces = probe.getBoundingClientRect().width;
    probe.textContent = 'AllowCursorto';
    const tight = probe.getBoundingClientRect().width;
    probe.remove();
    return withSpaces - tight > 3;
  });
}

async function openPreview(page) {
  await page.goto(`${base}/oauth/connect-preview`, { waitUntil: 'networkidle' });
  await waitForReadableText(page);
  await page.waitForTimeout(150);
}

const browser = await chromium.launch();
const page = await browser.newPage();
await mkdir(outDir, { recursive: true });

await page.setViewportSize({ width: 1280, height: 900 });
await openPreview(page);

await page
  .locator('section')
  .filter({ hasText: 'Login comparison' })
  .screenshot({ path: `${outDir}/oauth-login-comparison-desktop.png` });

await page
  .getByText('Connect flow', { exact: true })
  .locator('..')
  .screenshot({ path: `${outDir}/oauth-login-connect-desktop.png` });

await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
await waitForReadableText(page);
await page.locator('h1', { hasText: 'Welcome' }).waitFor();
await page.screenshot({ path: `${outDir}/oauth-login-default-desktop.png`, fullPage: false });

await openPreview(page);

const verifiedCard = page.locator('section').filter({ hasText: 'Verified (Cursor)' });
await verifiedCard.screenshot({ path: `${outDir}/oauth-consent-verified-card-desktop.png` });

const unknownCard = page.locator('section').filter({ hasText: 'Unverified host' });
await unknownCard.screenshot({ path: `${outDir}/oauth-consent-unverified-card-desktop.png` });

await browser.close();

const mobileBrowser = await chromium.launch();
const mobileContext = await mobileBrowser.newContext({ ...devices['iPhone 14'] });
const mobilePage = await mobileContext.newPage();
await openPreview(mobilePage);
await mobilePage
  .locator('section')
  .filter({ hasText: 'Login comparison' })
  .screenshot({ path: `${outDir}/oauth-login-comparison-mobile.png` });
await mobilePage
  .locator('section')
  .filter({ hasText: 'Verified (Cursor)' })
  .screenshot({ path: `${outDir}/oauth-consent-verified-mobile.png` });
await mobilePage
  .locator('section')
  .filter({ hasText: 'Unverified host' })
  .screenshot({ path: `${outDir}/oauth-consent-unverified-mobile.png` });
await mobileBrowser.close();

console.log('Saved OAuth UI screenshots to', outDir);