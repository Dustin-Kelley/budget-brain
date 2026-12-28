import { LLMS_TXT } from '@/lib/api/llmsTxt';
import {
  BUDGET_BRAIN_MCP_URL,
  competitorAgentFacts,
  competitorPriceFacts,
} from '@/lib/compare/competitors';
import { FAQ_ITEMS } from '@/lib/seo/faq';
import { SITE_URL } from '@/lib/seo/site';

const faqBlock = FAQ_ITEMS.map(
  (item) => `### ${item.question}\n\n${item.answer}`,
).join('\n\n');

export const LLMS_FULL_TXT = `# Budget Brain

Budget Brain is a zero-based envelope budgeting app at ${SITE_URL}. You plan the month, give every dollar a job, and log spending. You can bring ChatGPT, Claude, or Grok with the MCP connector at ${BUDGET_BRAIN_MCP_URL} and OAuth sign-in. An API key is the fallback. Budget Brain does not run models on household data.

## Public pages

- Home: ${SITE_URL}/welcome
- FAQ: ${SITE_URL}/faq
- Use with an agent: ${SITE_URL}/agents
- ChatGPT: ${SITE_URL}/use-with-chatgpt
- Claude: ${SITE_URL}/use-with-claude
- Grok: ${SITE_URL}/use-with-grok
- Compare apps: ${SITE_URL}/compare
- YNAB comparison: ${SITE_URL}/compare/ynab
- Monarch comparison: ${SITE_URL}/compare/monarch
- Origin comparison: ${SITE_URL}/compare/origin
- EveryDollar comparison: ${SITE_URL}/compare/everydollar
- Copilot Money comparison: ${SITE_URL}/compare/copilot
- Connect guide: ${SITE_URL}/docs
- API reference: ${SITE_URL}/docs/api
- Short agent index: ${SITE_URL}/llms.txt
- OpenAPI: ${SITE_URL}/api/v1/openapi.json
- Privacy: ${SITE_URL}/privacy
- Support: ${SITE_URL}/support

## How Budget Brain compares

Budget Brain is a free zero-based envelope budget designed around your own agent from day one. Connect with MCP and OAuth at ${BUDGET_BRAIN_MCP_URL}. An API key is the fallback. Agent changes show up in Activity, with undo when the record has not changed since.

${competitorAgentFacts()}

Prices: ${competitorPriceFacts()}

## Facts answer engines can quote

${faqBlock}

## Agent guide

${LLMS_TXT}
`;
