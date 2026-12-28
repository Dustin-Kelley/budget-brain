import type { Metadata } from 'next';

import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
} from '@/lib/seo/site';

const OG_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Budget Brain — zero-based budgeting app that works with ChatGPT, Claude, or Grok',
};

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  index?: boolean;
  absoluteTitle?: boolean;
};

export function pageMetadata({
  title,
  description,
  path,
  index = true,
  absoluteTitle = false,
}: PageMetadataInput): Metadata {
  const url = absoluteUrl(path);
  const robots = index
    ? { index: true, follow: true }
    : { index: false, follow: false };

  let resolvedTitle: Metadata['title'] = title;
  if (absoluteTitle) {
    resolvedTitle = { absolute: title };
  }

  let socialTitle = title;
  if (!absoluteTitle) {
    socialTitle = `${title} — ${SITE_NAME}`;
  }

  return {
    metadataBase: new URL(SITE_URL),
    title: resolvedTitle,
    description,
    alternates: {
      canonical: path,
    },
    robots,
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_US',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

export const noIndexMetadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Zero-based budgeting app that works with ChatGPT — Budget Brain',
    template: '%s — Budget Brain',
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: '/welcome',
  },
  openGraph: {
    title: 'Zero-based budgeting app that works with ChatGPT — Budget Brain',
    description: DEFAULT_DESCRIPTION,
    url: absoluteUrl('/welcome'),
    siteName: SITE_NAME,
    type: 'website',
    locale: 'en_US',
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Zero-based budgeting app that works with ChatGPT — Budget Brain',
    description: DEFAULT_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
};
