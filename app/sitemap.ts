import type { MetadataRoute } from 'next';

import { HELP_ARTICLES } from '@/lib/help/articles';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://www.budgetbrain.io';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const helpEntries = HELP_ARTICLES.map((article) => ({
    url: `${siteUrl}/help/${article.slug}`,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }));

  return [
    { url: `${siteUrl}/welcome`, lastModified, changeFrequency: 'monthly', priority: 1 },
    { url: `${siteUrl}/help`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    ...helpEntries,
    { url: `${siteUrl}/security`, lastModified, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteUrl}/docs`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/docs/api`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/changelog`, lastModified, changeFrequency: 'weekly', priority: 0.5 },
    { url: `${siteUrl}/privacy`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/support`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/login`, lastModified, changeFrequency: 'monthly', priority: 0.5 },
  ];
}