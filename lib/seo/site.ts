/** Canonical public origin. Always www — apex redirects here. */
export const SITE_URL = 'https://www.budgetbrain.io';

export const SITE_NAME = 'Budget Brain';

export const SITE_TAGLINE =
  'The budgeting system your agent can actually use.';

export const DEFAULT_DESCRIPTION =
  'Zero-based budgeting app that works with ChatGPT, Claude, or Grok. Plan every dollar, then let the agent you already pay for read and update the same budget.';

export const SUPPORT_EMAIL = 'kellydustin2018@gmail.com';

export const INDEXNOW_KEY = '7f3a9c2e1b84d06f5a7c9e2d4b1f8a60';

export const PUBLIC_PATHS = [
  '/welcome',
  '/faq',
  '/docs',
  '/docs/api',
  '/agents',
  '/use-with-chatgpt',
  '/use-with-claude',
  '/use-with-grok',
  '/compare',
  '/compare/ynab',
  '/compare/monarch',
  '/compare/origin',
  '/compare/everydollar',
  '/compare/copilot',
  '/privacy',
  '/support',
  '/llms.txt',
  '/llms-full.txt',
] as const;

export function absoluteUrl(path: string) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  if (path === '/') {
    return SITE_URL;
  }
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
