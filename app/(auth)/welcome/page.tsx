import type { Metadata } from 'next';

import { LandingPage } from '@/components/marketing/LandingPage';

const description =
  'Plan the month, track spending, and see where your money goes. Zero-based budgeting without bank connections.';

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  'https://budget-brain-kappa.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Budget Brain — Give every dollar a job',
  description,
  openGraph: {
    title: 'Budget Brain',
    description,
    type: 'website',
    images: [
      {
        url: '/icons/budget-brain-logo.png',
        width: 1408,
        height: 1408,
        alt: 'Budget Brain',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Budget Brain',
    description,
    images: ['/icons/budget-brain-logo.png'],
  },
};

export default function WelcomePage() {
  return <LandingPage />;
}