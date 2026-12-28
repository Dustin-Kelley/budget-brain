import { FaqList } from '@/components/marketing/FaqList';
import { MarketingChrome } from '@/components/marketing/MarketingChrome';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqPageJsonLd, siteGraphJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

export const metadata = pageMetadata({
  title: 'FAQ',
  description:
    'Answers about Budget Brain: ChatGPT, Claude, and Grok, privacy, price, zero-based budgeting, API keys, and bank connections.',
  path: '/faq',
});

export default function FaqPage() {
  return (
    <MarketingChrome active='/faq'>
      <JsonLd data={[...siteGraphJsonLd(), faqPageJsonLd()]} />
      <div className='landing-shell pt-12 pb-4 md:pt-16'>
        <p className='landing-pill inline-flex'>
          <span className='landing-pill-dot' aria-hidden />
          Plain answers
        </p>
        <h1 className='landing-h1 mt-5 max-w-3xl'>Budget Brain FAQ</h1>
        <p className='landing-sub mt-5 max-w-2xl'>
          What Budget Brain is, how agents fit in, and what the app does today.
        </p>
      </div>
      <FaqList
        heading='Common questions'
        intro='These are the questions people ask search and answer engines.'
      />
    </MarketingChrome>
  );
}
