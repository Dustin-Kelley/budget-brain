import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo/site';

const PRIVATE_PATHS = [
  '/plan',
  '/settings',
  '/accounts',
  '/transactions',
  '/debts',
  '/activity',
  '/onboarding',
  '/auth',
  '/login',
  '/verify-email',
  '/reset-password',
  '/error',
  '/offline',
  '/api/',
];

const PUBLIC_API_PATHS = [
  '/api/v1/openapi.json',
  '/api/v1/llms.txt',
  '/api/v1/health',
];

const AI_AND_SEARCH_AGENTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
  'Googlebot',
];

function crawlRule(userAgent: string) {
  return {
    userAgent,
    allow: ['/', '/welcome', ...PUBLIC_API_PATHS],
    disallow: PRIVATE_PATHS,
  };
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      crawlRule('*'),
      ...AI_AND_SEARCH_AGENTS.map((agent) => crawlRule(agent)),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
