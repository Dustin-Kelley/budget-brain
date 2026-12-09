/** Profile photo from Supabase Auth metadata, when a provider stored one. */
export function avatarUrlFromMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return null;
  const record = metadata as Record<string, unknown>;
  const candidates = [record.avatar_url, record.picture, record.avatar];
  for (const value of candidates) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
      return trimmed;
    }
  }
  return null;
}

/** Prefer the profile row URL, then OAuth metadata. */
export function resolveUserAvatarUrl(
  profileAvatarUrl: string | null | undefined,
  authMetadata: unknown,
) {
  const fromProfile = normalizeHttpUrl(profileAvatarUrl);
  if (fromProfile) return fromProfile;
  return avatarUrlFromMetadata(authMetadata);
}

/** One or two letters. Empty when there is nothing to abbreviate. */
export function initialsFromName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  email: string | null | undefined,
) {
  const first = (firstName ?? '').trim().charAt(0);
  const last = (lastName ?? '').trim().charAt(0);
  const fromName = `${first}${last}`;
  if (fromName) return fromName.toUpperCase();
  const fromEmail = (email ?? '').trim().charAt(0);
  if (fromEmail) return fromEmail.toUpperCase();
  return '';
}

export const AVATAR_BUCKET = 'avatars';
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_RENDER_PX = 256;
export const AVATAR_ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function normalizeHttpUrl(raw: string | null | undefined) {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}

/** Object key inside the avatars bucket: `{userId}/{fileName}`. */
export function avatarStorageObjectPath(userId: string, fileName: string) {
  return `${userId}/${fileName}`;
}

export function isOwnAvatarStoragePath(userId: string, storagePath: string) {
  if (!userId || !storagePath) return false;
  if (storagePath.includes('..')) return false;
  const prefix = `${userId}/`;
  return storagePath.startsWith(prefix) && storagePath.length > prefix.length;
}

/** Public URL for an object in the public avatars bucket. */
export function publicAvatarStorageUrl(supabaseUrl: string, storagePath: string) {
  const base = supabaseUrl.replace(/\/$/, '');
  const path = storagePath.replace(/^\//, '');
  return `${base}/storage/v1/object/public/${AVATAR_BUCKET}/${path}`;
}

export function isAllowedAvatarMime(mime: string) {
  return AVATAR_ALLOWED_MIME.has(mime);
}

export function avatarFileExtension(mime: string) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

/** Matches DB check: only this project's avatars URL under the user's uid folder. */
export function isValidStoredAvatarUrl(
  url: string | null | undefined,
  userId: string,
) {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return false;
  }
  const marker = '/storage/v1/object/public/avatars/';
  const index = trimmed.indexOf(marker);
  if (index === -1) return false;
  const path = trimmed.slice(index + marker.length);
  return isOwnAvatarStoragePath(userId, path);
}