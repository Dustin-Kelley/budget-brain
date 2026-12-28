export type CompareSlug =
  | 'ynab'
  | 'monarch'
  | 'origin'
  | 'everydollar'
  | 'copilot';

export type CompareRow = {
  topic: string;
  budgetBrain: string;
  other: string;
};

export type Competitor = {
  slug: CompareSlug;
  name: string;
  path: `/compare/${CompareSlug}`;
  navLabel: string;
  title: string;
  description: string;
  headline: string;
  intro: string;
  rows: CompareRow[];
  betterBudgetBrain: string;
  betterOther: string;
  sources: { label: string; href: string }[];
};

export const BUDGET_BRAIN_PRICE = 'Free today. No paid plan in the app.';

export const BUDGET_BRAIN_MCP_URL = 'https://www.budgetbrain.io/api/mcp';

export const BUDGET_BRAIN_AGENT_ACCESS =
  'MCP connector with OAuth sign-in. API key if the agent cannot use MCP. Read and write.';

export const BUDGET_BRAIN_MATRIX_AGENT = 'MCP with OAuth. API key as fallback.';

/** One place for competitor prices and agent facts. Matrix, compare pages, FAQ, and llms read from here. */
export const COMPETITOR_FACTS = {
  ynab: {
    name: 'YNAB',
    matrixPrice: '$109/year or $14.99/month.',
    articlePrice: '$109 a year, or $14.99 a month, plus tax where it applies.',
    priceSentence: 'YNAB is $109 a year or $14.99 a month.',
    matrixAgent: 'MCP server',
    matrixAssistant: 'MCP server for ChatGPT, Claude, and Gemini.',
    articleAgent:
      'MCP server. ChatGPT, Claude, and Gemini can read the plan and, if you allow it, make changes. YNAB says the MCP is only available for those three tools today.',
  },
  monarch: {
    name: 'Monarch',
    matrixPrice: 'Core $99.99/year or $14.99/month.',
    articlePrice:
      'Core is $99.99 a year or $14.99 a month. Plus is $199.99 a year.',
    priceSentence:
      'Monarch Core is $99.99 a year or $14.99 a month. Plus is $199.99 a year.',
    matrixAgent: 'MCP connector',
    matrixAssistant: 'Built-in AI Assistant, plus MCP connector.',
    articleAgent:
      'MCP connector, listed for Claude, ChatGPT, and Perplexity. Write access is optional. Monarch help says it cannot undo changes made by your agent. Grok is listed as coming soon.',
  },
  origin: {
    name: 'Origin',
    matrixPrice: '$99/year. Signup offers vary.',
    articlePrice:
      'Regular membership is $99 a year. Current offers and eligibility appear at signup.',
    priceSentence:
      'Origin’s regular membership is $99 a year. Signup offers vary.',
    matrixAgent: 'Built-in AI Advisor, plus MCP rolling out',
    matrixAssistant: 'Built-in AI Advisor, plus MCP rolling out.',
    articleAgent:
      'AI Advisor is built into Origin. MCP Connector is rolling out for Claude, ChatGPT, Grok, and other tools. You choose view-only or make changes. The latest bulk edit can be undone within 10 minutes.',
  },
  everydollar: {
    name: 'EveryDollar',
    matrixPrice: 'Free manual plan. Premium $79.99/year.',
    articlePrice:
      'Free version stays free. Premium is $79.99 a year or $17.99 a month.',
    priceSentence:
      'EveryDollar has a free manual plan. Premium is $79.99 a year or $17.99 a month.',
    matrixAgent: 'No official agent connector',
    matrixAssistant:
      'Ramsey coaching on Premium. No official agent connector.',
    articleAgent:
      'Built around the Ramsey plan. Premium adds coaching. EveryDollar does not publish an official API or MCP for your own agent.',
  },
  copilot: {
    name: 'Copilot Money',
    matrixPrice:
      '$109/year or $18/month. Home page shows a limited $9/month offer.',
    articlePrice:
      'Copilot lists $109 a year, or $18 a month, with a free trial. The home page currently shows a limited $9 a month offer.',
    priceSentence:
      'Copilot Money lists $109 a year or $18 a month. The home page currently shows a limited $9 a month offer.',
    matrixAgent: 'Read-only MCP connector',
    matrixAssistant: 'Built-in assistant, plus read-only MCP.',
    articleAgent:
      'A built-in money assistant lives inside Copilot Money. The MCP connector lets Claude, ChatGPT, Cursor, or Codex read your data. Copilot says write operations are not supported.',
  },
} as const;

export const MATRIX_COLUMNS = [
  { key: 'budgetBrain', label: 'Budget Brain' },
  { key: 'ynab', label: 'YNAB' },
  { key: 'monarch', label: 'Monarch' },
  { key: 'origin', label: 'Origin' },
  { key: 'everydollar', label: 'EveryDollar' },
  { key: 'copilot', label: 'Copilot Money' },
] as const;

export type MatrixKey = (typeof MATRIX_COLUMNS)[number]['key'];

export const MATRIX_ROWS: { topic: string; values: Record<MatrixKey, string> }[] =
  [
    {
      topic: 'Zero-based envelopes',
      values: {
        budgetBrain: 'Yes. Every dollar gets a job.',
        ynab: 'Yes. This is the YNAB method.',
        monarch: 'Flexible budgets. Not only zero-based.',
        origin: 'Category limits, with optional rollover.',
        everydollar: 'Yes. Give every dollar a job.',
        copilot: 'Category budgets with rollover.',
      },
    },
    {
      topic: 'Works with your agent',
      values: {
        budgetBrain: BUDGET_BRAIN_MATRIX_AGENT,
        ynab: COMPETITOR_FACTS.ynab.matrixAgent,
        monarch: COMPETITOR_FACTS.monarch.matrixAgent,
        origin: COMPETITOR_FACTS.origin.matrixAgent,
        everydollar: COMPETITOR_FACTS.everydollar.matrixAgent,
        copilot: COMPETITOR_FACTS.copilot.matrixAgent,
      },
    },
    {
      topic: 'Built-in assistant vs your agent',
      values: {
        budgetBrain: 'Designed around your own agent from day one.',
        ynab: COMPETITOR_FACTS.ynab.matrixAssistant,
        monarch: COMPETITOR_FACTS.monarch.matrixAssistant,
        origin: COMPETITOR_FACTS.origin.matrixAssistant,
        everydollar: COMPETITOR_FACTS.everydollar.matrixAssistant,
        copilot: COMPETITOR_FACTS.copilot.matrixAssistant,
      },
    },
    {
      topic: 'Undo agent changes',
      values: {
        budgetBrain: 'Yes. Activity feed with undo.',
        ynab: 'Review in YNAB. No MCP undo is published.',
        monarch: 'Help says agent changes cannot be undone.',
        origin: 'Latest bulk edit: undo within 10 minutes.',
        everydollar: 'No official agent writes.',
        copilot: 'Connector is read-only, so there is nothing to undo.',
      },
    },
    {
      topic: 'Shared household',
      values: {
        budgetBrain: 'One household budget.',
        ynab: 'Share with up to 5 others.',
        monarch: 'Add a partner for free.',
        origin: 'Partner access included.',
        everydollar: 'Share with a spouse.',
        copilot: 'Up to 3 people.',
      },
    },
    {
      topic: 'Bank sync',
      values: {
        budgetBrain: 'No. You log spending, or paste charges for your agent.',
        ynab: 'Yes. Direct import for supported banks.',
        monarch: 'Yes. 13,000+ institutions.',
        origin: 'Yes. Plaid, MX, Mastercard, plus CSV.',
        everydollar: 'Premium only. Free plan is manual.',
        copilot: 'Yes. 16,000+ institutions.',
      },
    },
    {
      topic: 'Investing and net worth',
      values: {
        budgetBrain: 'No. Monthly envelope plan only.',
        ynab: 'Account tracking. Not a full investing app.',
        monarch: 'Yes. Net worth and investments.',
        origin: 'Yes. Investing, plus wills. Tax filing is limited.',
        everydollar: 'Premium roadmap and net worth.',
        copilot: 'Yes. Investments and net worth.',
      },
    },
    {
      topic: 'Price',
      values: {
        budgetBrain: 'Free today.',
        ynab: COMPETITOR_FACTS.ynab.matrixPrice,
        monarch: COMPETITOR_FACTS.monarch.matrixPrice,
        origin: COMPETITOR_FACTS.origin.matrixPrice,
        everydollar: COMPETITOR_FACTS.everydollar.matrixPrice,
        copilot: COMPETITOR_FACTS.copilot.matrixPrice,
      },
    },
  ];

export const COMPETITORS: Competitor[] = [
  {
    slug: 'ynab',
    name: 'YNAB',
    path: '/compare/ynab',
    navLabel: 'YNAB',
    title: 'YNAB alternative',
    description:
      'A fair comparison of Budget Brain and YNAB. Zero-based envelopes, bank connections, price, and using ChatGPT, Claude, or Grok with your budget.',
    headline: 'Budget Brain as a YNAB alternative',
    intro:
      'Both apps use zero-based envelopes, and both can work with an outside agent. YNAB launched an official MCP server on December 17, 2026 for ChatGPT, Claude, and Gemini. Budget Brain is a free envelope budget designed around your own agent from day one. Connect with the MCP URL and OAuth sign-in. An API key is the fallback.',
    rows: [
      {
        topic: 'Budget method',
        budgetBrain: 'Zero-based envelopes. You give every dollar a job.',
        other: 'Zero-based envelopes. You give every dollar a job.',
      },
      {
        topic: 'Bank connection',
        budgetBrain:
          'No bank link. You log spending, or your agent files charges you paste.',
        other:
          'Bank connections are a core part of the product. Direct import supports select banks.',
      },
      {
        topic: 'Agent access',
        budgetBrain:
          BUDGET_BRAIN_AGENT_ACCESS,
        other: COMPETITOR_FACTS.ynab.articleAgent,
      },
      {
        topic: 'Undo agent changes',
        budgetBrain: 'Agent writes show up in Activity. You can undo a change if the record has not moved on.',
        other: 'You review changes in YNAB. YNAB does not publish an undo for MCP writes.',
      },
      {
        topic: 'Household',
        budgetBrain: 'One household budget.',
        other: 'Share one subscription with up to 5 other people.',
      },
      {
        topic: 'Price',
        budgetBrain: BUDGET_BRAIN_PRICE,
        other: COMPETITOR_FACTS.ynab.articlePrice,
      },
      {
        topic: 'Where you use it',
        budgetBrain: 'Web app. You can install it on a phone as a web app.',
        other: 'Web and native apps.',
      },
    ],
    betterBudgetBrain:
      'Choose Budget Brain if you want a free zero-based plan designed around your own agent, MCP with OAuth, and an Activity feed with one-tap undo. YNAB already has an MCP server. Budget Brain is free today, and Grok is a first-class agent here.',
    betterOther:
      'Choose YNAB if you want bank connections, a mature native app, and its MCP server for ChatGPT, Claude, or Gemini. Budget Brain does not try to replace bank sync.',
    sources: [
      { label: 'YNAB pricing', href: 'https://www.ynab.com/pricing' },
      {
        label: 'YNAB MCP announcement',
        href: 'https://www.ynab.com/whats-new/connect-ynab-to-chatgpt-claude-gemini',
      },
      {
        label: 'YNAB MCP help',
        href: 'https://support.ynab.com/en_us/mcp-S1wvNaXAMe',
      },
    ],
  },
  {
    slug: 'monarch',
    name: 'Monarch',
    path: '/compare/monarch',
    navLabel: 'Monarch',
    title: 'Monarch alternative',
    description:
      'A fair comparison of Budget Brain and Monarch. Envelope budgeting, bank connections, price, and using ChatGPT, Claude, or Grok with your budget.',
    headline: 'Budget Brain as a Monarch alternative',
    intro:
      'Monarch is a paid money app built around tracking accounts, net worth, and investments. It has a built-in assistant and an MCP connector listed in the Claude and ChatGPT directories. Budget Brain is a free zero-based envelope budget designed around your own agent from day one.',
    rows: [
      {
        topic: 'Main job',
        budgetBrain: 'Zero-based envelope budget for the month.',
        other: 'Money tracking and budgeting across accounts, with net worth.',
      },
      {
        topic: 'Bank connection',
        budgetBrain:
          'No bank link. You log spending, or your agent files charges you paste.',
        other: 'Connects to 13,000+ banks and financial institutions.',
      },
      {
        topic: 'Agent access',
        budgetBrain:
          BUDGET_BRAIN_AGENT_ACCESS,
        other: COMPETITOR_FACTS.monarch.articleAgent,
      },
      {
        topic: 'Household',
        budgetBrain: 'One household budget.',
        other: 'Add a partner for free.',
      },
      {
        topic: 'Price',
        budgetBrain: BUDGET_BRAIN_PRICE,
        other: COMPETITOR_FACTS.monarch.articlePrice,
      },
      {
        topic: 'Where you use it',
        budgetBrain: 'Web app. You can install it on a phone as a web app.',
        other: 'Web, mobile, and iPad.',
      },
    ],
    betterBudgetBrain:
      'Choose Budget Brain if you want zero-based envelopes, MCP with OAuth, and one-tap undo in Activity. Monarch already has an MCP connector. Budget Brain is free today and built around the agent from the start.',
    betterOther:
      'Choose Monarch if you want automatic bank tracking, net worth, investments, a built-in assistant, and its MCP connector. Budget Brain does not connect to banks.',
    sources: [
      { label: 'Monarch pricing', href: 'https://www.monarch.com/pricing' },
      {
        label: 'Monarch MCP',
        href: 'https://www.monarch.com/features/mcp',
      },
      {
        label: 'Monarch MCP help',
        href: 'https://help.monarch.com/hc/en-us/articles/50207234679956-Monarch-MCP-Connector',
      },
    ],
  },
  {
    slug: 'origin',
    name: 'Origin',
    path: '/compare/origin',
    navLabel: 'Origin',
    title: 'Origin alternative',
    description:
      'A fair comparison of Budget Brain and Origin. Zero-based envelopes, Origin AI Advisor, bank sync, price, and using ChatGPT, Claude, or Grok with your budget.',
    headline: 'Budget Brain as an Origin alternative',
    intro:
      'Origin is a paid all-in-one money app with bank sync, investing, wills, its own AI Advisor, and an MCP connector that is rolling out. Budget Brain is a free zero-based envelope budget that works with the ChatGPT, Claude, or Grok you already use.',
    rows: [
      {
        topic: 'Budget method',
        budgetBrain: 'Zero-based envelopes. You give every dollar a job.',
        other:
          'Monthly category limits, with optional rollover. Origin says this is not the same workflow as YNAB envelopes.',
      },
      {
        topic: 'Bank connection',
        budgetBrain:
          'No bank link. You log spending, or your agent files charges you paste.',
        other:
          'Connects through Plaid, MX, and Mastercard. CSV import is also supported.',
      },
      {
        topic: 'Agent access',
        budgetBrain:
          BUDGET_BRAIN_AGENT_ACCESS,
        other: COMPETITOR_FACTS.origin.articleAgent,
      },
      {
        topic: 'Household',
        budgetBrain: 'One household budget.',
        other: 'Partner access is included.',
      },
      {
        topic: 'Beyond the budget',
        budgetBrain: 'Budget, debts, and an activity feed with undo.',
        other:
          'Investing, net worth, forecasting, and wills. Tax filing for 2027 is limited to eligible employer-sponsored members.',
      },
      {
        topic: 'Price',
        budgetBrain: BUDGET_BRAIN_PRICE,
        other: COMPETITOR_FACTS.origin.articlePrice,
      },
    ],
    betterBudgetBrain:
      'Choose Budget Brain if you want a true zero-based envelope plan, a free app, and an Activity feed you can undo after every agent change. Your agent can do the data entry. You stay in the same budget in the app.',
    betterOther:
      'Choose Origin if you want bank sync, investing, estate documents, a built-in advisor, and MCP as it rolls out. Budget Brain does not try to be that all-in-one platform.',
    sources: [
      {
        label: 'Origin FAQ on price, rollover, partners, and connections',
        href: 'https://useorigin.com/resources/blog/your-most-asked-questions-about-origin-answered',
      },
      {
        label: 'Origin annual plan billing',
        href: 'https://support.useorigin.com/hc/en-us/articles/27538341764621-How-will-I-be-billed-for-the-annual-plan',
      },
      {
        label: 'Origin MCP Connector help',
        href: 'https://support.useorigin.com/hc/en-us/articles/51216715110925-Connect-Origin-to-Claude-ChatGPT-and-other-AI-assistants',
      },
      {
        label: 'Origin home page',
        href: 'https://useorigin.com/',
      },
    ],
  },
  {
    slug: 'everydollar',
    name: 'EveryDollar',
    path: '/compare/everydollar',
    navLabel: 'EveryDollar',
    title: 'EveryDollar alternative',
    description:
      'A fair comparison of Budget Brain and EveryDollar. Zero-based budgeting, bank connect, price, and using ChatGPT, Claude, or Grok with your budget.',
    headline: 'Budget Brain as an EveryDollar alternative',
    intro:
      'EveryDollar is Ramsey’s zero-based budget. The free plan is manual. Premium adds bank connect. Budget Brain is also a free zero-based plan, and it is built so ChatGPT, Claude, or Grok can read and update it through MCP, with an API key as the fallback. EveryDollar does not publish an official agent connector.',
    rows: [
      {
        topic: 'Budget method',
        budgetBrain: 'Zero-based envelopes. You give every dollar a job.',
        other: 'Zero-based. You give every dollar a job before the month begins.',
      },
      {
        topic: 'Bank connection',
        budgetBrain:
          'No bank link. You log spending, or your agent files charges you paste.',
        other:
          'Free plan is manual. Premium connects banks through Plaid and Mastercard.',
      },
      {
        topic: 'Agent access',
        budgetBrain:
          BUDGET_BRAIN_AGENT_ACCESS,
        other: COMPETITOR_FACTS.everydollar.articleAgent,
      },
      {
        topic: 'Household',
        budgetBrain: 'One household budget.',
        other: 'A spouse can share the same budget.',
      },
      {
        topic: 'Price',
        budgetBrain: BUDGET_BRAIN_PRICE,
        other: COMPETITOR_FACTS.everydollar.articlePrice,
      },
      {
        topic: 'Where you use it',
        budgetBrain: 'Web app. You can install it on a phone as a web app.',
        other: 'iOS, Android, and the web. Premium is US-only.',
      },
    ],
    betterBudgetBrain:
      'Choose Budget Brain if you want zero-based envelopes and an agent that can log spending or help plan the month. Every change from the agent shows up in Activity, and you can undo it.',
    betterOther:
      'Choose EveryDollar if you want the Ramsey plan, a free manual budget, or Premium bank sync and coaching. Budget Brain does not connect to a bank.',
    sources: [
      {
        label: 'EveryDollar overview and free vs Premium',
        href: 'https://www.ramseysolutions.com/money/everydollar/ramsey',
      },
      {
        label: 'EveryDollar Premium price',
        href: 'https://everydollar.help.ramseysolutions.com/hc/en-us/articles/21544207900685-EveryDollar-Premium-Subscription-Cost',
      },
    ],
  },
  {
    slug: 'copilot',
    name: 'Copilot Money',
    path: '/compare/copilot',
    navLabel: 'Copilot Money',
    title: 'Copilot Money alternative',
    description:
      'A fair comparison of Budget Brain and Copilot Money. Envelope budgeting, bank connections, price, and using ChatGPT, Claude, or Grok with your budget.',
    headline: 'Budget Brain as a Copilot Money alternative',
    intro:
      'Copilot Money is a paid tracking app with bank sync, investments, net worth, a built-in money assistant, and a read-only MCP for Claude, ChatGPT, Cursor, and Codex. Budget Brain is a free zero-based envelope budget that your own ChatGPT, Claude, or Grok can read and update through MCP, with an API key as the fallback.',
    rows: [
      {
        topic: 'Budget method',
        budgetBrain: 'Zero-based envelopes. You give every dollar a job.',
        other: 'Category budgets with rollover, built around synced spending.',
      },
      {
        topic: 'Bank connection',
        budgetBrain:
          'No bank link. You log spending, or your agent files charges you paste.',
        other: 'Connects to 16,000+ institutions, including investments.',
      },
      {
        topic: 'Agent access',
        budgetBrain:
          BUDGET_BRAIN_AGENT_ACCESS,
        other: COMPETITOR_FACTS.copilot.articleAgent,
      },
      {
        topic: 'Household',
        budgetBrain: 'One household budget.',
        other: 'Up to 3 people on one subscription.',
      },
      {
        topic: 'Price',
        budgetBrain: BUDGET_BRAIN_PRICE,
        other: COMPETITOR_FACTS.copilot.articlePrice,
      },
      {
        topic: 'Where you use it',
        budgetBrain: 'Web app. You can install it on a phone as a web app.',
        other: 'iPhone, iPad, Mac, and the web.',
      },
    ],
    betterBudgetBrain:
      'Choose Budget Brain if you want to assign every dollar and let your agent log spending or change the plan. Copilot’s connector can answer questions. It cannot write.',
    betterOther:
      'Choose Copilot Money if you want automatic bank sync, investments, net worth, native Apple apps, and a polished assistant. Budget Brain does not connect to banks or track a portfolio.',
    sources: [
      { label: 'Copilot Money home page', href: 'https://www.copilot.money/' },
      {
        label: 'Copilot Money pricing notes',
        href: 'https://www.copilot.money/llms.txt',
      },
      {
        label: 'Copilot Money connector',
        href: 'https://www.copilot.money/connector',
      },
      {
        label: 'Copilot Money help: connecting to AI tools',
        href: 'https://help.copilot.money/en/articles/14758080-connecting-to-ai-tools',
      },
    ],
  },
];

export function competitorPriceFacts() {
  return [
    COMPETITOR_FACTS.ynab.priceSentence,
    COMPETITOR_FACTS.monarch.priceSentence,
    COMPETITOR_FACTS.origin.priceSentence,
    COMPETITOR_FACTS.everydollar.priceSentence,
    COMPETITOR_FACTS.copilot.priceSentence,
  ].join(' ');
}

export function competitorAgentFacts() {
  return (Object.keys(COMPETITOR_FACTS) as CompareSlug[])
    .map((slug) => {
      const facts = COMPETITOR_FACTS[slug];
      return `${facts.name}: ${facts.articleAgent}`;
    })
    .join(' ');
}

export function competitorBySlug(slug: CompareSlug) {
  const competitor = COMPETITORS.find((item) => item.slug === slug);
  if (!competitor) {
    throw new Error(`Unknown competitor: ${slug}`);
  }
  return competitor;
}
