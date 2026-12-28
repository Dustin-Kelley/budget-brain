import { AgentGuide } from '@/components/marketing/AgentGuide';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with ChatGPT',
  description:
    'Connect ChatGPT to Budget Brain with a scoped API key. Your agent can read the budget and, if you allow it, log spending or update the plan.',
  path: '/use-with-chatgpt',
});

export default function UseWithChatgptPage() {
  return (
    <AgentGuide
      active='/agents'
      eyebrow='ChatGPT'
      title='Use Budget Brain with ChatGPT'
      description='Budget Brain works with the ChatGPT subscription you already pay for. You create a scoped API key, give ChatGPT the key and the house rules, and it can read or update the same budget you edit in the app.'
      crumbs={[
        { name: 'Home', path: '/welcome' },
        { name: 'Agents', path: '/agents' },
        { name: 'ChatGPT', path: '/use-with-chatgpt' },
      ]}
      setup={[
        'In a Custom GPT, or in a chat that can call HTTPS APIs, tell ChatGPT the Budget Brain base URL is https://www.budgetbrain.io/api/v1.',
        'Share https://www.budgetbrain.io/llms.txt and your API key. There is no official ChatGPT connector yet.',
      ]}
    />
  );
}
