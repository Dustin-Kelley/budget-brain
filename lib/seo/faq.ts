export type FaqItem = {
  question: string;
  answer: string;
};

/** Visible FAQ copy. JSON-LD must use these same sentences. */
export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is Budget Brain?',
    answer:
      'Budget Brain is a zero-based budgeting app. You plan the month, give every dollar a job in an envelope, and log what you spend. You can do that by hand, or you can connect ChatGPT, Claude, or Grok so your agent can read and update the same budget.',
  },
  {
    question: 'Does Budget Brain work with ChatGPT, Claude, or Grok?',
    answer:
      'Yes. Budget Brain does not run its own AI on your household data. You bring the ChatGPT, Claude, or Grok subscription you already pay for. You create a scoped API key in Settings, give that key to your agent, and the agent can read the budget and, if you allow it, log spending or change the plan.',
  },
  {
    question: 'Is my data safe, and what can the agent see?',
    answer:
      'Your budget lives in your household account. An agent only sees what its API key allows. A read-only key can look at the plan, spending, and debts. A write key can also change those numbers. The agent cannot see another household. You can revoke a key anytime in Settings. Budget Brain does not sell your financial data.',
  },
  {
    question: 'Is Budget Brain free?',
    answer:
      'Yes. Budget Brain is free to use today. There is no paid plan in the app. If you connect an agent, you use the ChatGPT, Claude, or Grok subscription you already have.',
  },
  {
    question: 'How is Budget Brain different from YNAB, Monarch, or Copilot?',
    answer:
      'YNAB, Monarch, and Copilot are full money apps. They usually connect to banks and charge a subscription. Budget Brain is a zero-based envelope budget built so your own agent can use it. It does not connect to your bank. You log spending yourself, or you paste charges and your agent files them. You stay in control of every dollar in the app.',
  },
  {
    question: 'What is zero-based budgeting?',
    answer:
      'Zero-based budgeting means you give every dollar of income a job until nothing is left unassigned. In Budget Brain that job is an envelope, such as Groceries or Gas. When you spend, the money comes out of that envelope. The goal is a plan where income minus planned amounts is about zero.',
  },
  {
    question: 'Do I need an API key?',
    answer:
      'No. You can use Budget Brain without an agent. You only need an API key if you want ChatGPT, Claude, Grok, or a script to read or update the budget. You create keys in Settings, choose read or write access, and revoke them whenever you want.',
  },
  {
    question: 'Does Budget Brain connect to my bank?',
    answer:
      'No. Budget Brain does not link to your bank. You add accounts and balances by hand. You log spending in the app, or you paste charges from a statement and your agent files them under the right envelope.',
  },
];
