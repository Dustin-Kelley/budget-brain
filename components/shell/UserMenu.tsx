'use client';

import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserAvatar } from './UserAvatar';

const LINKS = [
  { href: '/settings', label: 'Settings' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/transactions/import', label: 'Import CSV' },
  { href: '/activity', label: 'Activity' },
  { href: '/docs', label: 'Connect your agent' },
] as const;

export function UserMenu({
  initial,
  imageUrl,
}: {
  initial: string;
  imageUrl?: string | null;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          className='bb-avatar-link rounded-full'
          aria-label='Account menu'
        >
          <UserAvatar
            initial={initial}
            imageUrl={imageUrl}
            className='size-[34px] text-[12px] md:size-[34px]'
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className='min-w-[200px]'
      >
        {LINKS.map((item) => (
          <DropdownMenuItem
            key={item.href}
            asChild
          >
            <Link href={item.href}>{item.label}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href='/welcome'>Marketing site</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}