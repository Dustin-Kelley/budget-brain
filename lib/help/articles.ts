export type HelpSection = {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
};

export type HelpArticle = {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  sections: HelpSection[];
};

export const HELP_ARTICLES: HelpArticle[] = [
  {
    slug: 'getting-started',
    title: 'Getting started',
    description: 'Sign in, meet the Home screen, and open your first budget month.',
    keywords: ['login', 'welcome', 'home', 'onboarding', 'sign in'],
    sections: [
      {
        paragraphs: [
          'Go to Sign in from the marketing site or open /login. Enter your email address. Budget Brain sends a one-time code (and a magic link in some environments) — there is no password to remember.',
          'After you confirm the code, you land on Welcome first, then use Home (/) as your signed-in overview. If you are new, the onboarding flow can ask for a household name and how you want to connect an agent.',
        ],
      },
      {
        heading: 'Main navigation',
        paragraphs: ['The app shell lists these primary screens:'],
        bullets: [
          'Home — month summary, projection, and a link to Activity.',
          'Budget (/plan) — your zero-based plan for the selected month.',
          'Transactions (/transactions) — spending you have logged against the plan.',
          'Debts (/debts) — balances and payoff planning.',
          'Settings (/settings) — profile, household, connections, and appearance.',
        ],
      },
      {
        heading: 'Accounts',
        paragraphs: [
          'Accounts (/accounts) is where you add checking, savings, or card accounts and type in balances manually. Budget Brain does not connect to your bank in the current app — you enter balances yourself.',
        ],
      },
    ],
  },
  {
    slug: 'zero-based-basics',
    title: 'Zero-based budgeting basics',
    description: 'Give every dollar a job for the month you are planning.',
    keywords: ['zero based', 'envelope', 'income', 'remaining', 'plan'],
    sections: [
      {
        paragraphs: [
          'Each calendar month has its own budget in Budget Brain. On the Budget screen you set income for the month, then assign amounts to category groups and line items until the plan matches what you intend to spend and save.',
          'The Budget screen shows tabs such as Plan (your groups and items) and can surface Remaining so you can see what is left to assign as you edit.',
        ],
      },
      {
        heading: 'Month navigation',
        paragraphs: [
          'Use the month stepper at the top of the app to move between months. If a month is empty, the app can copy structure from a recent earlier month when that feature is enabled for your household.',
        ],
      },
      {
        heading: 'Rollover and reset',
        paragraphs: [
          'Advanced month actions (rollover, reset) live in budget tools on the plan screen for signed-in users. Use them only when you intend to change how a month carries forward.',
        ],
      },
    ],
  },
  {
    slug: 'categories-and-money',
    title: 'Categories and moving money',
    description: 'Groups, line items, targets, and reordering on the Budget screen.',
    keywords: ['category', 'group', 'line item', 'move', 'reorder', 'assign'],
    sections: [
      {
        paragraphs: [
          'Your plan is organized into category groups. Each group holds line items — the envelopes you fund for the month. Tap amounts on the Budget screen to edit planned values.',
        ],
      },
      {
        heading: 'Reorder groups',
        paragraphs: [
          'Groups can be moved up or down so your plan matches how you think about spending. Use the move controls on each group card on the Budget screen.',
        ],
      },
      {
        heading: 'Due days',
        paragraphs: [
          'Line items can store a due day of the month when your household has the matching database field. That helps you see timing inside the plan.',
        ],
      },
      {
        heading: 'Debts and categories',
        paragraphs: [
          'Debts you track under Debts can link to budget line items so minimum payments stay visible in the plan.',
        ],
      },
    ],
  },
  {
    slug: 'transactions',
    title: 'Transactions',
    description: 'Log spending and income against your plan from the Transactions screen.',
    keywords: ['transaction', 'spend', 'filter', 'account', 'search'],
    sections: [
      {
        paragraphs: [
          'Open Transactions from the main navigation. The list respects the month in the URL and filters you apply (account, category group, line item, search text, and more).',
        ],
      },
      {
        heading: 'Add a transaction',
        paragraphs: [
          'Use the add control on Transactions (or the plan’s transaction entry where available) to record an amount, date, payee, and which line item it belongs to. Edits update your plan’s activity for that month.',
        ],
      },
      {
        heading: 'Plan tab',
        paragraphs: [
          'Inside Budget, the Transactions tab groups entries by date for the active month so you can reconcile while you plan.',
        ],
      },
    ],
  },
  {
    slug: 'households-and-partners',
    title: 'Households and partners',
    description: 'One shared budget per household and where to see members.',
    keywords: ['household', 'partner', 'shared', 'members', 'family'],
    sections: [
      {
        paragraphs: [
          'Every user belongs to a household. Budget data — plans, transactions, debts, and activity — is scoped to that household so partners see the same numbers.',
        ],
      },
      {
        heading: 'Members in Settings',
        paragraphs: [
          'Open Settings and scroll to Household Members. You will see names, emails, and avatars for everyone in the household. Your row is marked as you.',
        ],
      },
      {
        heading: 'Adding someone',
        paragraphs: [
          'The Add Member button is visible on the household card. If you need to add a partner and the button does not complete an invite yet, email Support from the Support page and we will help you merge or invite accounts.',
        ],
      },
    ],
  },
  {
    slug: 'connect-an-agent',
    title: 'Connecting an agent (MCP)',
    description: 'OAuth-first MCP connector plus optional API keys.',
    keywords: ['mcp', 'claude', 'chatgpt', 'oauth', 'api key', 'agent'],
    sections: [
      {
        paragraphs: [
          'Budget Brain exposes a remote MCP server so Claude, ChatGPT, or other tools can read and update your household budget with your permission.',
        ],
      },
      {
        heading: 'Recommended: MCP with OAuth',
        bullets: [
          'Connector URL: https://www.budgetbrain.io/api/mcp (same as /mcp on your site origin).',
          'In your AI app, add a custom MCP / connector with that URL.',
          'Sign in to Budget Brain when prompted and approve scopes on the consent screen. You can turn individual permissions on or off before you allow access.',
        ],
        paragraphs: [
          'Full setup steps and copy-paste prompts live on the Connect your agent page (/docs).',
        ],
      },
      {
        heading: 'API keys (fallback)',
        paragraphs: [
          'In Settings → API keys, create a named key and choose scopes. The full key is shown once — copy it immediately. Send it as Authorization: Bearer bb_live_… on REST or MCP if your client does not use OAuth.',
          'REST details are on /docs/api.',
        ],
      },
      {
        heading: 'Revoke access',
        paragraphs: [
          'Settings → Connected agents lists OAuth connections — use Revoke to remove MCP access. For manual keys, use Revoke on each key in the API keys section.',
        ],
      },
      {
        heading: 'MCP tools (high level)',
        bullets: [
          'Reads: get_budget_overview, get_home_summary, find_transactions, list_debts, whoami, and related summaries.',
          'Writes: log_expense / log_income, set or update income, rename or delete groups and line items, update or delete transactions, update_debt (debts:write), undo_activity.',
          'update_debt accepts apr (or interest_rate) and can link a budget line item to a debt — unknown fields are rejected.',
        ],
        paragraphs: ['Machine-readable lists: GET /api/v1/llms.txt and /docs/api.'],
      },
    ],
  },
  {
    slug: 'activity-and-undo',
    title: 'Activity and undo',
    description: 'See who changed the budget and undo eligible agent writes.',
    keywords: ['activity', 'undo', 'agent', 'audit', 'history'],
    sections: [
      {
        paragraphs: [
          'Activity (/activity) lists recent changes for your household — both your edits and writes from connected agents. Open it from Settings or the View activity link on Home.',
        ],
      },
      {
        heading: 'Undo',
        paragraphs: [
          'When an agent made a change and the underlying record has not changed since, an Undo button appears on that activity row. Undo restores the prior snapshot. Your own edits are listed for visibility but are not undone from this screen.',
        ],
      },
    ],
  },
  {
    slug: 'account-and-data-deletion',
    title: 'Account and data deletion',
    description: 'Log out, revoke agents, and request full deletion.',
    keywords: ['delete', 'logout', 'privacy', 'remove account', 'data'],
    sections: [
      {
        paragraphs: [
          'Use Log out at the bottom of Settings to end your session on that device.',
        ],
      },
      {
        heading: 'Before you leave',
        bullets: [
          'Revoke OAuth connections and API keys in Settings so agents lose access immediately.',
          'Download or export anything you need from the app screens — there is no separate export wizard in the current product.',
        ],
      },
      {
        heading: 'Request deletion',
        paragraphs: [
          'To delete your account and household data, email the address on the Support page. The Privacy Policy describes that we process deletion requests and remove associated data.',
        ],
      },
    ],
  },
  {
    slug: 'faq',
    title: 'FAQ',
    description: 'Short answers to common questions.',
    keywords: ['faq', 'bank', 'price', 'iphone', 'ios', 'sync'],
    sections: [
      {
        heading: 'Does Budget Brain connect to my bank?',
        paragraphs: [
          'Not in the current web app. You type account balances on Accounts and add transactions yourself on the Transactions screen. Bank linking is not available in the public agent API either.',
        ],
      },
      {
        heading: 'Is there an iOS app?',
        paragraphs: [
          'Budget Brain is available on the web and as an iOS app. Both use the same household data when you sign in with the same email.',
        ],
      },
      {
        heading: 'Do partners see the same budget?',
        paragraphs: [
          'Yes, when you share one household. All members see the same plan, transactions, and debts for that household.',
        ],
      },
      {
        heading: 'Where are security details?',
        paragraphs: [
          'Read the Security page (/security) for how sign-in, database access, API keys, and hosting work today.',
        ],
      },
      {
        heading: 'Something broke — how do I get help?',
        paragraphs: [
          'Email Support from /support or browse these articles with the search box on the Help center home.',
        ],
      },
    ],
  },
];

const helpBySlug = Object.fromEntries(
  HELP_ARTICLES.map((article) => [article.slug, article]),
) as Record<string, HelpArticle>;

export function getHelpArticle(slug: string): HelpArticle | undefined {
  if (!Object.hasOwn(helpBySlug, slug)) return undefined;
  return helpBySlug[slug];
}