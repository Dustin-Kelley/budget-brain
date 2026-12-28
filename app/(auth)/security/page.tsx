import type { Metadata } from 'next';

import { PublicPageLayout } from '@/components/marketing/PublicPageChrome';
import { SecurityContent } from '@/components/marketing/SecurityContent';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Security — Budget Brain',
  description:
    'How Budget Brain protects sign-in, household data, API keys, and MCP agent access.',
  alternates: { canonical: '/security' },
  openGraph: {
    title: 'Security — Budget Brain',
    description:
      'Passwordless sign-in, Supabase row-level security, scoped API keys, and OAuth MCP consent.',
    type: 'website',
  },
};

export default function SecurityPage() {
  return (
    <PublicPageLayout>
      <main className='container max-w-3xl flex-1 px-4 py-12 md:py-20'>
        <h1 className='mb-2 text-3xl font-bold tracking-tight md:text-4xl'>Security</h1>
        <p className='mb-10 text-sm text-muted-foreground'>Last updated: December 28, 2026</p>
        <SecurityContent />
      </main>
    </PublicPageLayout>
  );
}