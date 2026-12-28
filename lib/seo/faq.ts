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
      'YNAB, Monarch, Origin, EveryDollar, and Copilot Money are full money apps. Most of them connect to banks, and most charge a subscription. YNAB has an official MCP server. Monarch has an MCP connector. Origin has a built-in AI Advisor, and its MCP connector is rolling out. Copilot Money has a built-in assistant and a read-only MCP connector. EveryDollar does not publish an official agent connector. Budget Brain is a free zero-based envelope budget designed around your own agent from day one. A scoped API key works with any agent. It does not connect to your bank. Agent changes show up in Activity, and you can undo them.',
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
