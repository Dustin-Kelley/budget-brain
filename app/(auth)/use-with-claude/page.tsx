import { AgentGuide } from '@/components/marketing/AgentGuide';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with Claude',
  description:
    'Connect Claude to Budget Brain with the MCP connector and OAuth sign-in. Use an API key if Claude cannot add the connector.',
  path: '/use-with-claude',
});

export default function UseWithClaudePage() {
  return (
    <AgentGuide
      active='/agents'
      eyebrow='Claude'
      title='Use Budget Brain with Claude'
      description='Claude can add a custom MCP connector on Free, Pro, Max, Ultra, Team, and Enterprise. Add the Budget Brain connector, sign in with OAuth, and Claude can read or update the same budget you edit in the app.'
      crumbs={[
        { name: 'Home', path: '/welcome' },
        { name: 'Agents', path: '/agents' },
        { name: 'Claude', path: '/use-with-claude' },
      ]}
      setup={[
        'In Claude, open Connectors and add a custom connector.',
        'Choose OAuth when Claude asks how to sign in.',
      ]}
      planNote='Claude’s Help Center says custom connectors using remote MCP are available on Free, Pro, Max, Ultra, Team, and Enterprise. Free users are limited to one custom connector. On Team, only Owners and Primary Owners can add a custom connector. On Enterprise, Owners, Primary Owners, and people with a custom role that includes Manage access to Libraries can add one. Members then connect with their own account. Source: https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp'
    />
  );
}
