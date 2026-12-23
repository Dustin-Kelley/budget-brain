import { Inter } from 'next/font/google';

/** Unauthenticated and marketing routes render without the app chrome. */
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-landing',
});

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${inter.variable} flex min-h-screen flex-col`}>
      {children}
    </div>
  );
}