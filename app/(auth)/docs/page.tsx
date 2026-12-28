import type { Metadata } from 'next';

import { ConnectAgentDocsPage } from '@/components/marketing/connect-docs/ConnectAgentDocsPage';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Connect your agent — Budget Brain',
  description:
    'Give ChatGPT, Claude, or Grok a scoped API key so your agent can read and update your household budget. You stay in control.',
  alternates: {
    canonical: '/docs',
  },
  openGraph: {
    title: 'Connect your agent — Budget Brain',
    description:
      'Bring your own agent to your envelope budget. Scoped keys, llms.txt house rules, and starter prompts.',
    type: 'website',
  },
};

export default function DocsConnectPage() {
  return <ConnectAgentDocsPage />;
}