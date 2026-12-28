import { AgentGuide } from '@/components/marketing/AgentGuide';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with Grok',
  description:
    'Connect Grok to Budget Brain with the MCP connector and OAuth sign-in. Use an API key if Grok cannot add the connector.',
  path: '/use-with-grok',
});

export default function UseWithGrokPage() {
  return (
    <AgentGuide
      active='/agents'
      eyebrow='Grok'
      title='Use Budget Brain with Grok'
      description='Grok’s docs say connectors are available to all Grok users. Add the Budget Brain MCP connector, sign in with OAuth, and Grok can read or update the same budget you edit in the app.'
      crumbs={[
        { name: 'Home', path: '/welcome' },
        { name: 'Agents', path: '/agents' },
        { name: 'Grok', path: '/use-with-grok' },
      ]}
      setup={[
        'Go to grok.com/connectors, choose New Connector, then Custom.',
        'Complete the sign-in Grok asks for.',
      ]}
      planNote='Grok’s connector docs say connectors are available to all Grok users. They do not name a separate plan requirement for a custom MCP connector. On Grok Business and Enterprise, a team admin must first add the connector in the cloud console before members can connect it. Sources: https://docs.grok.com/grok/connectors and https://docs.grok.com/grok/connector-management'
    />
  );
}
