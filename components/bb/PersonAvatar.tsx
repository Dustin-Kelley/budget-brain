'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initialsFromName } from '@/lib/avatar';
import { cn } from '@/lib/utils';

export type PersonAvatarProps = {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  imageUrl?: string | null;
  /** Tailwind size class, e.g. size-5 or size-11 */
  className?: string;
  fallbackClassName?: string;
  /** When false, render nothing if there is no image and no initials. */
  showInitialsFallback?: boolean;
};

/**
 * Household member or submitter mark. Photo when available, otherwise initials.
 */
export function PersonAvatar({
  firstName,
  lastName,
  email,
  imageUrl,
  className,
  fallbackClassName,
  showInitialsFallback = true,
}: PersonAvatarProps) {
  const initials = initialsFromName(firstName, lastName, email);
  const label = [firstName, lastName].filter(Boolean).join(' ').trim() || email || '';

  if (!imageUrl && !initials && !showInitialsFallback) {
    return null;
  }

  return (
    <Avatar
      className={cn('bb-avatar text-[11px] font-semibold', className)}
      title={label || undefined}
    >
      {imageUrl ? (
        <AvatarImage
          src={imageUrl}
          alt=''
        />
      ) : null}
      <AvatarFallback className={cn('text-[11px] font-semibold', fallbackClassName)}>
        {initials || (showInitialsFallback ? '·' : '')}
      </AvatarFallback>
    </Avatar>
  );
}