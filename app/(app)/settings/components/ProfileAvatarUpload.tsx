'use client';

import { useRef, useState } from 'react';
import { PersonAvatar } from '@/components/bb/PersonAvatar';
import { Button } from '@/components/ui/button';
import {
  AVATAR_ALLOWED_MIME,
  AVATAR_MAX_BYTES,
  AVATAR_RENDER_PX,
  avatarFileExtension,
  avatarStorageObjectPath,
  AVATAR_BUCKET,
} from '@/lib/avatar';
import { createClient } from '@/utils/supabase/client';
import {
  confirmAvatarUpload,
  removeAvatar,
} from '@/app/mutations/updateAvatar';

type ProfileAvatarUploadProps = {
  userId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  /** Photo saved on the users row (not OAuth metadata). */
  storedAvatarUrl: string | null;
  initialDisplayUrl: string | null;
  oauthDisplayUrl?: string | null;
};

export function ProfileAvatarUpload({
  userId,
  firstName,
  lastName,
  email,
  storedAvatarUrl,
  initialDisplayUrl,
  oauthDisplayUrl = null,
}: ProfileAvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialDisplayUrl);
  const [hasStoredAvatar, setHasStoredAvatar] = useState(Boolean(storedAvatarUrl));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPickFile(file: File) {
    setError(null);
    if (!AVATAR_ALLOWED_MIME.has(file.type)) {
      setError('Use a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setError('Image must be 2 MB or smaller.');
      return;
    }

    setBusy(true);
    try {
      const blob = await resizeAvatarToSquare(file, AVATAR_RENDER_PX);
      if (blob.size > AVATAR_MAX_BYTES) {
        setError('Image is still too large after resize.');
        return;
      }

      const ext = avatarFileExtension(blob.type || file.type);
      const fileName = `${crypto.randomUUID()}.${ext}`;
      const objectPath = avatarStorageObjectPath(userId, fileName);

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(objectPath, blob, {
          cacheControl: '3600',
          upsert: false,
          contentType: blob.type || file.type,
        });

      if (uploadError) {
        setError(uploadError.message || 'Upload failed.');
        return;
      }

      const result = await confirmAvatarUpload(objectPath);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      const localPreview = URL.createObjectURL(blob);
      setPreviewUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return localPreview;
      });
      setHasStoredAvatar(true);
    } catch (cause) {
      console.error(cause);
      setError('Could not process that image.');
    } finally {
      setBusy(false);
    }
  }

  async function onRemove() {
    setError(null);
    setBusy(true);
    try {
      const result = await removeAvatar();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setPreviewUrl(oauthDisplayUrl);
      setHasStoredAvatar(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
      <PersonAvatar
        firstName={firstName}
        lastName={lastName}
        email={email}
        imageUrl={previewUrl}
        className='size-20 text-[15px]'
      />
      <div className='flex min-w-0 flex-1 flex-col gap-2'>
        <p className='text-[13px] text-[var(--bb-sub)]'>
          Square crop, about 256px. JPEG, PNG, or WebP up to 2 MB.
        </p>
        {error ? (
          <p
            className='text-[13px] text-[var(--bb-text)]'
            role='alert'
          >
            {error}
          </p>
        ) : null}
        <div className='flex flex-wrap gap-2'>
          <input
            ref={inputRef}
            type='file'
            accept='image/jpeg,image/png,image/webp'
            className='sr-only'
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void onPickFile(file);
            }}
          />
          <Button
            type='button'
            variant='outline'
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? 'Saving…' : hasStoredAvatar ? 'Replace photo' : 'Upload photo'}
          </Button>
          {hasStoredAvatar ? (
            <Button
              type='button'
              variant='ghost'
              disabled={busy}
              onClick={() => void onRemove()}
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Center-crop to square and draw at most `size` px per side. */
export async function resizeAvatarToSquare(file: File, size: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = Math.floor((bitmap.width - side) / 2);
  const sy = Math.floor((bitmap.height - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas unavailable');
  }
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  bitmap.close();

  const mime = file.type === 'image/png' ? 'image/png' : 'image/webp';
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Encode failed'));
          return;
        }
        resolve(blob);
      },
      mime,
      mime === 'image/webp' ? 0.92 : undefined,
    );
  });
}