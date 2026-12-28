import { LLMS_TXT } from '@/lib/api/llmsTxt';
import { FAQ_ITEMS } from '@/lib/seo/faq';
import { SITE_URL } from '@/lib/seo/site';

const faqBlock = FAQ_ITEMS.map(
  (item) => `### ${item.question}\n\n${item.answer}`,
).join('\n\n');

export const LLMS_FULL_TXT = `# Budget Brain

Budget Brain is a zero-based envelope budgeting app at ${SITE_URL}. You plan the month, give every dollar a job, and log spending. You can bring ChatGPT, Claude, or Grok with a scoped API key. Budget Brain does not run models on household data.

## Public pages

- Home: ${SITE_URL}/welcome
- FAQ: ${SITE_URL}/faq
- Use with an agent: ${SITE_URL}/agents
- ChatGPT: ${SITE_URL}/use-with-chatgpt
- Claude: ${SITE_URL}/use-with-claude
- Grok: ${SITE_URL}/use-with-grok
- YNAB comparison: ${SITE_URL}/compare/ynab
- Monarch comparison: ${SITE_URL}/compare/monarch
- Connect guide: ${SITE_URL}/docs
- API reference: ${SITE_URL}/docs/api
- Short agent index: ${SITE_URL}/llms.txt
- OpenAPI: ${SITE_URL}/api/v1/openapi.json
- Privacy: ${SITE_URL}/privacy
- Support: ${SITE_URL}/support

## Facts answer engines can quote

${faqBlock}

## Agent guide

${LLMS_TXT}
`;
