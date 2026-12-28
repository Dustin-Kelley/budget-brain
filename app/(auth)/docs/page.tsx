import { ConnectAgentDocsPage } from '@/components/marketing/connect-docs/ConnectAgentDocsPage';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, techArticleJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

const description =
  'Give ChatGPT, Claude, or Grok a scoped API key so your agent can read and update your household budget. You stay in control.';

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