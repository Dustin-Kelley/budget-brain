import { AgentGuide } from '@/components/marketing/AgentGuide';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with Claude',
  description:
    'Connect Claude to Budget Brain with a scoped API key. Claude can read the budget and, if you allow it, log spending or update the plan.',
  path: '/use-with-claude',
});

export default function UseWithClaudePage() {
  return (
    <AgentGuide
      active='/agents'
      eyebrow='Claude'
      title='Use Budget Brain with Claude'
      description='Budget Brain works with the Claude subscription you already pay for. You create a scoped API key, paste the setup in the first message, and Claude can read or update the same budget you edit in the app.'
      crumbs={[
        { name: 'Home', path: '/welcome' },
        { name: 'Agents', path: '/agents' },
        { name: 'Claude', path: '/use-with-claude' },
      ]}
      setup={[
        'In Claude on the web or desktop, paste the API key instructions in the first message.',
        'Tell Claude to read https://www.budgetbrain.io/llms.txt and to send Authorization: Bearer with your key on each request.',
      ]}
    />
  );
}
