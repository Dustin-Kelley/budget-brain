import Link from 'next/link';

export function LegalFooterLinks() {
  return (
    <div className='flex flex-wrap justify-center gap-4 sm:justify-end'>
      <Link href='/docs' className='landing-link text-xs'>
        Connect your agent
      </Link>
      <Link href='/docs/api' className='landing-link text-xs'>
        API reference
      </Link>
      <Link href='/security' className='landing-link text-xs'>
        Security
      </Link>
      <Link href='/privacy' className='landing-link text-xs'>
        <span className='hidden sm:inline'>Privacy Policy</span>
        <span className='sm:hidden'>Privacy</span>
      </Link>
      <Link href='/support' className='landing-link text-xs'>
        Support
      </Link>
    </div>
  );
}
