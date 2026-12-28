import type { Metadata } from 'next';

import { SecurityTrustPage } from '@/components/marketing/security/SecurityTrustPage';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Security & trust — Budget Brain',
  description:
    'How Budget Brain protects household budget data: encryption, row-level security, scoped API keys, and your choices.',
  alternates: {
    canonical: '/security',
  },
  openGraph: {
    title: 'Security & trust — Budget Brain',
    description:
      'Trust center for envelope budgeting with bring-your-own-agent: RLS, scoped keys, and responsible disclosure.',
    type: 'website',
  },
};

export default function SecurityPage() {
  return <SecurityTrustPage />;
}
