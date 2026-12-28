import type { Metadata } from 'next';

import { ApiDocsPage } from '@/components/marketing/api-docs/ApiDocsPage';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'API reference — Budget Brain',
  description:
    'HTTP API for envelope budgeting: personal API keys, scopes, and endpoints for advisors and AI agents.',
  alternates: {
    canonical: '/docs/api',
  },
  openGraph: {
    title: 'Budget Brain API',
    description:
      'Read and update your household budget with a personal API key. Documentation for humans and agents.',
    type: 'website',
  },
};

export default function ApiDocsRoute() {
  return <ApiDocsPage />;
}