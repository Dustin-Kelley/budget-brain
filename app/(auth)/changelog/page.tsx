import type { Metadata } from 'next';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { PublicPageLayout } from '@/components/marketing/PublicPageChrome';
import { parseChangelog } from '@/lib/changelog/parseChangelog';
import { renderChangelogItem } from '@/lib/changelog/renderChangelogItem';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Changelog — Budget Brain',
  description:
    'What is new in Budget Brain — releases and improvements to your household budget.',
  alternates: { canonical: '/changelog' },
  openGraph: {
    title: 'Changelog — Budget Brain',
    description:
      'Release notes for monthly budgeting, transactions, debts, household sharing, and Agent integrations.',
    type: 'website',
  },
};

function loadChangelogReleases() {
  const filePath = path.join(process.cwd(), 'CHANGELOG.md');
  const markdown = readFileSync(filePath, 'utf8');
  return parseChangelog(markdown);
}

function formatReleaseDate(isoDate: string | null): string | null {
  if (!isoDate) {
    return null;
  }
  const date = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function ChangelogPage() {
  const releases = loadChangelogReleases();

  return (
    <PublicPageLayout>
      <main className='container max-w-3xl flex-1 px-4 py-12 md:px-6 md:py-20'>
        <h1 className='mb-2 text-3xl font-bold tracking-tight md:text-4xl'>
          Changelog
        </h1>
        <p className='mb-10 text-muted-foreground'>
          Release notes for the Budget Brain web app. Versions match the iOS
          app when we ship together.
        </p>

        <div className='space-y-12'>
          {releases.map((release) => {
            const formattedDate = formatReleaseDate(release.date);
            return (
              <section
                key={release.version}
                className='scroll-mt-24 border-b border-border pb-12 last:border-b-0'
              >
                <div className='mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1'>
                  <h2 className='text-2xl font-semibold tracking-tight'>
                    Version {release.version}
                  </h2>
                  {formattedDate ? (
                    <time
                      dateTime={release.date ?? undefined}
                      className='text-sm text-muted-foreground'
                    >
                      {formattedDate}
                    </time>
                  ) : null}
                </div>

                <div className='space-y-8'>
                  {release.sections.map((section) => (
                    <div key={`${release.version}-${section.title}`}>
                      <h3 className='mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--bb-accent)]'>
                        {section.title}
                      </h3>
                      <ul className='list-disc space-y-2 pl-5 leading-relaxed'>
                        {section.items.map((item, index) => (
                          <li
                            key={`${release.version}-${section.title}-${index}`}
                            className='text-muted-foreground marker:text-[var(--bb-accent)]'
                          >
                            {renderChangelogItem(item)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </PublicPageLayout>
  );
}