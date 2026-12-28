import { LandingPage } from '@/components/marketing/LandingPage';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqPageJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { DEFAULT_DESCRIPTION } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'Zero-based budgeting app that works with ChatGPT — Budget Brain',
  description: DEFAULT_DESCRIPTION,
  path: '/welcome',
  absoluteTitle: true,
});

export default function WelcomePage() {
  return (
    <>
      <JsonLd data={faqPageJsonLd()} />
      <LandingPage />
    </>
  );
}
