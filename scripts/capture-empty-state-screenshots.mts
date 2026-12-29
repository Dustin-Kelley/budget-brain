/**
 * Signed-in UI captures for empty states + Debt label + Keep an eye on.
 * Uses demo credentials from budget-brain-native eas.json (read-only sign-in).
 */
import { mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServerClient } from '@supabase/ssr';
import type { CookieSerializeOptions } from 'cookie';

const ARTIFACTS = '/opt/cursor/artifacts';
const DESIGN_DIR = '/tmp/bb-empty-states/claude-design-empty';
const EMPTY_MONTH = 'January-2099';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const appUrl =
  process.env.PLAYWRIGHT_BASE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  'http://127.0.0.1:3000';
const demoEmail = 'review@budgetbrain.app';
const demoPassword = 'Review123!';

async function main() {
  if (!url || !anon) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY required');
  }

  await mkdir(ARTIFACTS, { recursive: true });

  const designPairs = [
    ['09-desktop-home-empty-dark.png', 'home-empty-dark-design.png'],
    ['10-desktop-budget-empty-dark.png', 'budget-empty-dark-design.png'],
    ['11-desktop-transactions-empty-dark.png', 'transactions-empty-dark-design.png'],
    ['12-desktop-debts-empty-dark.png', 'debts-empty-dark-design.png'],
    ['13-desktop-home-empty-light.png', 'home-empty-light-design.png'],
  ] as const;

  for (const [src, dest] of designPairs) {
    await copyFile(path.join(DESIGN_DIR, src), path.join(ARTIFACTS, dest));
  }

  type CookieRow = {
    name: string;
    value: string;
    options?: CookieSerializeOptions;
  };
  const jar: CookieRow[] = [];

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return jar.map(({ name, value }) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        for (const row of cookiesToSet) {
          const index = jar.findIndex((c) => c.name === row.name);
          if (row.value) {
            if (index >= 0) {
              jar[index] = row;
            } else {
              jar.push(row);
            }
          } else if (index >= 0) {
            jar.splice(index, 1);
          }
        }
      },
    },
  });

  const { error } = await supabase.auth.signInWithPassword({
    email: demoEmail,
    password: demoPassword,
  });
  if (error) {
    throw new Error(error.message);
  }
  if (jar.length === 0) {
    throw new Error('Sign-in succeeded but no auth cookies were written');
  }
  console.log('Auth cookies:', jar.map((c) => c.name).join(', '));

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    colorScheme: 'dark',
  });

  const host = new URL(appUrl).hostname;
  await context.addCookies(
    jar.map(({ name, value, options }) => ({
      name,
      value,
      domain: host,
      path: options?.path ?? '/',
      httpOnly: options?.httpOnly ?? false,
      secure: options?.secure ?? false,
      sameSite:
        options?.sameSite === 'strict' || options?.sameSite === 'none'
          ? options.sameSite
          : 'Lax',
    })),
  );

  const page = await context.newPage();
  page.setDefaultNavigationTimeout(120_000);
  await page.goto(`${appUrl}/`, { waitUntil: 'commit' });
  await page.waitForURL((u) => u.pathname === '/' || u.pathname === '/onboarding', {
    timeout: 90_000,
  });

  async function shot(name: string, goto: string, testId?: string) {
    await page.goto(`${appUrl}${goto}`, { waitUntil: 'commit' });
    if (testId) {
      await page.getByTestId(testId).waitFor({ timeout: 45_000 });
    } else {
      await page.waitForTimeout(600);
    }
    await page.screenshot({
      path: path.join(ARTIFACTS, name),
      fullPage: false,
    });
  }

  await shot('home-empty-dark-build.png', `/?month=${EMPTY_MONTH}`, 'empty-state-home');
  await shot('budget-empty-dark-build.png', `/plan?month=${EMPTY_MONTH}`, 'empty-state-budget');
  await shot(
    'transactions-empty-dark-build.png',
    `/transactions?month=${EMPTY_MONTH}`,
    'empty-state-transactions',
  );
  await shot('debts-empty-dark-build.png', '/debts', 'empty-state-debts');

  await page.emulateMedia({ colorScheme: 'light' });
  await shot('home-empty-light-build.png', `/?month=${EMPTY_MONTH}`, 'empty-state-home');

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(`${appUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('keep-an-eye-on').waitFor({ timeout: 45_000 }).catch(() => undefined);
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(ARTIFACTS, 'home-keep-eye-debt-nav-build.png'),
    fullPage: false,
  });

  await browser.close();
  console.log('Screenshots saved to', ARTIFACTS);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});