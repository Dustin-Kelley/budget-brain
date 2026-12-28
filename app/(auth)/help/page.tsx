import type { Metadata } from 'next';

import { PublicPageLayout } from '@/components/marketing/PublicPageChrome';
import { HelpCenterSearch } from '@/components/marketing/help/HelpCenterSearch';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Help center — Budget Brain',
  description:
    'Guides for zero-based budgeting, transactions, households, agents, and account care in Budget Brain.',
  alternates: { canonical: '/help' },
  openGraph: {
    title: 'Help center — Budget Brain',
    description: 'Searchable help for the Budget Brain web and iOS apps.',
    type: 'website',
  },
};

export default function HelpCenterPage() {
  return (
    <PublicPageLayout>
      <main className='container max-w-3xl flex-1 px-4 py-12 md:py-20'>
        <h1 className='mb-3 text-3xl font-bold tracking-tight md:text-4xl'>Help center</h1>
        <p className='mb-10 text-lg text-muted-foreground'>
          Step-by-step guides based on the live app. Search below or open an article.
        </p>
        <HelpCenterSearch />
      </main>
    </PublicPageLayout>
  );
}