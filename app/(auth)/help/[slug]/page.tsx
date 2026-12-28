import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { PublicPageLayout } from '@/components/marketing/PublicPageChrome';
import { HelpArticleBody } from '@/components/marketing/help/HelpArticleBody';
import { HELP_ARTICLES, getHelpArticle } from '@/lib/help/articles';

export const dynamicParams = false;

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

type Params = { slug: string };

export function generateStaticParams() {
  return HELP_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getHelpArticle(slug);
  if (!article) {
    return { title: 'Help — Budget Brain' };
  }
  return {
    metadataBase: new URL(siteUrl),
    title: `${article.title} — Budget Brain Help`,
    description: article.description,
    alternates: { canonical: `/help/${slug}` },
    openGraph: {
      title: `${article.title} — Budget Brain Help`,
      description: article.description,
      type: 'article',
    },
  };
}

export default async function HelpArticlePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const article = getHelpArticle(slug);
  if (!article) notFound();

  return (
    <PublicPageLayout>
      <main className='container max-w-3xl flex-1 px-4 py-12 md:py-20'>
        <Link
          href='/help'
          className='mb-6 inline-block text-[13px] text-muted-foreground transition-colors hover:text-foreground'
        >
          ← Help center
        </Link>
        <h1 className='mb-3 text-3xl font-bold tracking-tight md:text-4xl'>{article.title}</h1>
        <p className='mb-10 text-muted-foreground'>{article.description}</p>
        <HelpArticleBody article={article} />
        <div className='mt-12 rounded-[16px] border bg-card p-5 text-[14px] text-muted-foreground'>
          Still stuck?{' '}
          <Link href='/support' className='text-primary underline underline-offset-4'>
            Contact Support
          </Link>{' '}
          or read{' '}
          <Link href='/security' className='text-primary underline underline-offset-4'>
            Security
          </Link>
          .
        </div>
      </main>
    </PublicPageLayout>
  );
}