import { CompareArticle } from '@/components/marketing/CompareArticle';
import { competitorBySlug } from '@/lib/compare/competitors';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

const competitor = competitorBySlug('everydollar');

export const metadata = pageMetadata({
  title: competitor.title,
  description: competitor.description,
  path: competitor.path,
});

export default function CompareEverydollarPage() {
  return <CompareArticle competitor={competitor} />;
}
