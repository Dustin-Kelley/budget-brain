import { ConnectAgentDocsPage } from '@/components/marketing/connect-docs/ConnectAgentDocsPage';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, techArticleJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

const description =
  'Connect ChatGPT, Claude, or Grok with the Budget Brain MCP connector and OAuth sign-in. Use an API key if the agent cannot use MCP.';

export const metadata = pageMetadata({
  title: 'Connect ChatGPT, Claude, or Grok',
  description,
  path: '/docs',
});

export default function DocsConnectPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/welcome' },
            { name: 'Connect your agent', path: '/docs' },
          ]),
          techArticleJsonLd({
            title: 'Connect ChatGPT, Claude, or Grok to Budget Brain',
            description,
            path: '/docs',
          }),
        ]}
      />
      <ConnectAgentDocsPage />
    </>
  );
}