import { ApiDocsPage } from '@/components/marketing/api-docs/ApiDocsPage';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, techArticleJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

const description =
  'API for envelope budgeting: personal API keys, scopes, and endpoints for agents that read and update a household budget.';

export const metadata = pageMetadata({
  title: 'API reference',
  description,
  path: '/docs/api',
});

export default function ApiDocsRoute() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/welcome' },
            { name: 'Connect your agent', path: '/docs' },
            { name: 'API reference', path: '/docs/api' },
          ]),
          techArticleJsonLd({
            title: 'Budget Brain API reference',
            description,
            path: '/docs/api',
          }),
        ]}
      />
      <ApiDocsPage />
    </>
  );
}