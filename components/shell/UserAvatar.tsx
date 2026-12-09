'use client';

import { PersonAvatar } from '@/components/bb/PersonAvatar';
import { cn } from '@/lib/utils';

/**
 * Header mark for the signed-in person. A photo when available,
 * otherwise initials. Uses near-black / white bb styling.
 */
export function UserAvatar({
  initial,
  imageUrl,
  className,
}: {
  initial: string;
  imageUrl?: string | null;
  className?: string;
}) {
  const letters = initial.trim().slice(0, 2);
  const first = letters.charAt(0) || null;
  const last = letters.charAt(1) || null;

  return (
    <PersonAvatar
      firstName={first}
      lastName={last}
      imageUrl={imageUrl}
      className={cn('size-11 text-[13px]', className)}
    />
  );
}
