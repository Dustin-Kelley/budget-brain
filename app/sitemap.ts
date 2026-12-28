import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo/site';

const pages: {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}[] = [
  { path: '/welcome', changeFrequency: 'weekly', priority: 1 },
  { path: '/faq', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/agents', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/use-with-chatgpt', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/use-with-claude', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/use-with-grok', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/compare', changeFrequency: 'monthly', priority: 0.85 },
  { path: '/compare/ynab', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/compare/monarch', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/compare/origin', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/compare/everydollar', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/compare/copilot', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/docs', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/docs/api', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/llms.txt', changeFrequency: 'weekly', priority: 0.6 },
  { path: '/llms-full.txt', changeFrequency: 'weekly', priority: 0.5 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/support', changeFrequency: 'yearly', priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((page) => ({
    url: `${SITE_URL}${page.path}`,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
