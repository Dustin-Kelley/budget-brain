import { AgentGuide } from '@/components/marketing/AgentGuide';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with Grok',
  description:
    'Connect Grok to Budget Brain with a scoped API key. Grok can read the budget and, if you allow it, log spending or update the plan.',
  path: '/use-with-grok',
});

export default function UseWithGrokPage() {
  return (
    <AgentGuide
      active='/agents'
      eyebrow='Grok'
      title='Use Budget Brain with Grok'
      description='Budget Brain works with the Grok subscription you already pay for. You create a scoped API key, give Grok the house rules and OpenAPI document, and it can read or update the same budget you edit in the app.'
      crumbs={[
        { name: 'Home', path: '/welcome' },
        { name: 'Agents', path: '/agents' },
        { name: 'Grok', path: '/use-with-grok' },
      ]}
      setup={[
        'In Grok, or another assistant that can call custom tools, load https://www.budgetbrain.io/llms.txt and https://www.budgetbrain.io/api/v1/openapi.json.',
        'Send your bearer key on each request. POST creates need a fresh Idempotency-Key.',
      ]}
    />
  );
}
