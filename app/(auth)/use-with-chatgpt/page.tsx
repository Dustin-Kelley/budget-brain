import { AgentGuide } from '@/components/marketing/AgentGuide';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'Use with ChatGPT',
  description:
    'Connect ChatGPT to Budget Brain with the MCP connector and OAuth sign-in. Use an API key if ChatGPT cannot add the connector.',
  path: '/use-with-chatgpt',
});

export default function UseWithChatgptPage() {
  return (
    <AgentGuide
      active='/agents'
      eyebrow='ChatGPT'
      title='Use Budget Brain with ChatGPT'
      description='If ChatGPT can add a custom MCP server, add the Budget Brain connector, sign in with OAuth, and ChatGPT can read or update the same budget you edit in the app. If your plan cannot add the connector, use an API key.'
      crumbs={[
        { name: 'Home', path: '/welcome' },
        { name: 'Agents', path: '/agents' },
        { name: 'ChatGPT', path: '/use-with-chatgpt' },
      ]}
      setup={[
        'On ChatGPT web, open Plugins, then Add custom MCP server.',
        'OpenAI’s Help Center says you do not need to turn on Developer mode first.',
      ]}
      planNote='OpenAI’s Help Center says custom MCP server connections and full MCP support are available for ChatGPT Business and Enterprise/Edu on ChatGPT web, not on mobile. On Business, only admins and owners can create and publish those connections. On Enterprise and Edu, admins can grant selected members permission to create them, and only admins and owners can publish. The Help Center article does not list Free, Go, Plus, or Pro for custom MCP connections. ChatGPT’s pricing page lists Developer mode (beta) for Plus and Pro, and not for Free or Go, but that page does not say Developer mode adds a custom MCP server. If your ChatGPT plan cannot add the connector, use an API key. Sources: https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt and https://chatgpt.com/pricing'
    />
  );
}
