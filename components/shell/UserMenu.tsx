'use client';

import Link from 'next/link';
import { UserAvatar } from './UserAvatar';

export function UserMenu({
  initial,
  imageUrl,
}: {
  initial: string;
  imageUrl?: string | null;
}) {
  return (
    <Link
      href='/settings'
      className='bb-avatar-link rounded-full'
      aria-label='Settings'
    >
      <UserAvatar
        initial={initial}
        imageUrl={imageUrl}
        className='size-[34px] text-[12px] md:size-[34px]'
      />
    </Link>
  );
}