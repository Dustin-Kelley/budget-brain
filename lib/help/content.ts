export type HelpCategoryId =
  | 'getting-started'
  | 'budgeting'
  | 'money'
  | 'agents'
  | 'privacy';

export type HelpCategory = {
  id: HelpCategoryId;
  label: string;
};

export const HELP_CATEGORIES: HelpCategory[] = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'budgeting', label: 'Budgeting' },
  { id: 'money', label: 'Money & accounts' },
  { id: 'agents', label: 'Agents & API' },
  { id: 'privacy', label: 'Privacy & security' },
];

export type HelpArticleId =
  | 'sign-in'
  | 'zero-based'
  | 'months'
  | 'plan-edit'
  | 'left-to-budget'
  | 'transactions'
  | 'accounts'
  | 'debts'
  | 'household'
  | 'api-keys'
  | 'connect-docs'
  | 'privacy-short';

export type HelpArticle = {
  id: HelpArticleId;
  categoryId: HelpCategoryId;
  title: string;
  summary: string;
  paragraphs: string[];
};

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'sign-in',
    categoryId: 'getting-started',
    title: 'Sign in with email',
    summary: 'Passwordless one-time codes and where sessions apply.',
    paragraphs: [
      'Open Login, enter your email, and use the 6-digit code from your inbox. There is no password to remember.',
      'Use the same browser host (localhost vs 127.0.0.1) consistently so cookies stay valid.',
      'After sign-in you may see Welcome once; your overview lives on Home.',
    ],
  },
  {
    id: 'zero-based',
    categoryId: 'budgeting',
    title: 'Zero-based envelopes',
    summary: 'Every dollar of income gets a job before the month is done.',
    paragraphs: [
      'Income for the month is assigned to groups and line items until Left to budget reaches zero.',
      'Spending files against those envelopes on the Transactions screen.',
      'Home summarizes income, budgeted, spent, and what is left.',
    ],
  },
  {
    id: 'months',
    categoryId: 'budgeting',
    title: 'Planning by month',
    summary: 'Each calendar month has its own plan; copy from a recent month when empty.',
    paragraphs: [
      'Use the month picker on Plan to switch periods.',
      'If a month has no plan yet, Budget Brain can copy structure from the most recent earlier month.',
      'Rollover and reload actions refresh from the server — use them after big imports.',
    ],
  },
  {
    id: 'plan-edit',
    categoryId: 'budgeting',
    title: 'Editing the plan',
    summary: 'Change amounts, reorder categories, and set due days on line items.',
    paragraphs: [
      'Tap a line to edit its planned amount. Groups roll up totals automatically.',
      'Use move up / move down on categories when you want a custom order.',
      'Due days on line items are optional reminders inside the month view.',
    ],
  },
  {
    id: 'left-to-budget',
    categoryId: 'budgeting',
    title: 'Left to budget',
    summary: 'The number that should hit zero when your month is fully assigned.',
    paragraphs: [
      'Left to budget = planned income minus all assignments for the month.',
      'A positive balance means you still have dollars to assign; negative means you over-allocated.',
      'Agents that move money between envelopes update the same totals you see on Plan.',
    ],
  },
  {
    id: 'transactions',
    categoryId: 'money',
    title: 'Transactions',
    summary: 'Log spending and income against the month you are budgeting.',
    paragraphs: [
      'Transactions attach to a budget month, not only the receipt date.',
      'Filter by category, account, income vs expense, or unassigned items.',
      'Imports and agents append rows here; you can edit or recategorize anytime.',
    ],
  },
  {
    id: 'accounts',
    categoryId: 'money',
    title: 'Accounts',
    summary: 'Track cash and spending accounts used in your plan.',
    paragraphs: [
      'Accounts live under Accounts in the app shell. They describe where money sits, not live bank sync today.',
      'Link accounts to transactions when you want clearer reporting.',
      'Purpose labels (for example discretionary spend) help group behavior on Home.',
    ],
  },
  {
    id: 'debts',
    categoryId: 'money',
    title: 'Debts',
    summary: 'Track balances and tie payments to budget line items.',
    paragraphs: [
      'Create a debt with balance and APR, then link a plan line item for its payment.',
      'Debts view shows payoff context alongside your envelope plan.',
      'Agent writes respect the same household scope as manual edits.',
    ],
  },
  {
    id: 'household',
    categoryId: 'getting-started',
    title: 'Household',
    summary: 'One shared budget boundary for members and agents.',
    paragraphs: [
      'Every user belongs to a household. Plan, transactions, and debts are household-scoped.',
      'Settings shows profile and household details. Invites follow product rules in Settings.',
      'Realtime sync bumps a version so multiple devices converge after edits.',
    ],
  },
  {
    id: 'api-keys',
    categoryId: 'agents',
    title: 'API keys',
    summary: 'Scoped keys for scripts and custom integrations.',
    paragraphs: [
      'Create a key in Settings with read and/or write scopes. Copy the secret once; only a prefix is stored.',
      'Revoke keys immediately if a client leaks. Revoked keys fail every request.',
      'OAuth connections are separate under Connected agents but follow the same scope model.',
    ],
  },
  {
    id: 'connect-docs',
    categoryId: 'agents',
    title: 'Connect your agent',
    summary: 'MCP, OAuth, and the public connect guide.',
    paragraphs: [
      'The connect guide at /docs walks through ChatGPT, Claude, and Grok setup.',
      'API reference at /docs/api lists endpoints, scopes, and curl examples.',
      'Use Activity to review agent changes and undo when supported.',
    ],
  },
  {
    id: 'privacy-short',
    categoryId: 'privacy',
    title: 'Privacy & security basics',
    summary: 'Where data lives and how to delete an account.',
    paragraphs: [
      'Data is stored in Supabase Postgres with row-level security on household_id.',
      'Read the Privacy Policy and Security trust center for full detail.',
      'Email support to request deletion; we process within 30 days.',
    ],
  },
];

const normalize = (value: string) => value.trim().toLowerCase();

export function filterHelpArticles(
  articles: HelpArticle[],
  query: string,
  categoryId: HelpCategoryId | 'all' = 'all',
): HelpArticle[] {
  const q = normalize(query);
  return articles.filter((article) => {
    if (categoryId !== 'all' && article.categoryId !== categoryId) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      article.title,
      article.summary,
      article.id,
      article.categoryId,
      ...article.paragraphs,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}
