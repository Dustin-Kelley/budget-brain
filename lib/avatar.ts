/** Hosts Supabase Auth providers may store on user metadata (email OTP has none). */
export const OAUTH_AVATAR_HOSTS = new Set([
  'lh3.googleusercontent.com',
  'avatars.githubusercontent.com',
  'platform-lookaside.fbsbx.com',
  'graph.facebook.com',
  'cdn.discordapp.com',
  'media.licdn.com',
]);

function hostnameFromUrl(raw: string) {
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function isAllowedOAuthAvatarHost(hostname: string | null | undefined) {
  if (!hostname) return false;
  return OAUTH_AVATAR_HOSTS.has(hostname.toLowerCase());
}

export function isAllowedOAuthAvatarUrl(url: string | null | undefined) {
  if (!url) return false;
  const host = hostnameFromUrl(url.trim());
  return isAllowedOAuthAvatarHost(host);
}

/** Profile photo from Supabase Auth metadata, when a provider stored one. */
export function avatarUrlFromMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return null;
  const record = metadata as Record<string, unknown>;
  const candidates = [record.avatar_url, record.picture, record.avatar];
  for (const value of candidates) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
      continue;
    }
    if (isAllowedOAuthAvatarUrl(trimmed)) {
      return trimmed;
    }
  }
  return null;
}

/** Prefer the profile row URL, then OAuth metadata. */
export function resolveUserAvatarUrl(
  profileAvatarUrl: string | null | undefined,
  authMetadata: unknown,
  userId?: string | null,
  supabaseUrl?: string | null,
) {
  const fromProfile = normalizeHttpUrl(profileAvatarUrl);
  if (
    fromProfile &&
    isValidProfileAvatarUrl(fromProfile, userId ?? null, supabaseUrl)
  ) {
    return fromProfile;
  }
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

function isSupabaseProjectHost(hostname: string, supabaseUrl: string | null | undefined) {
  const projectHost = supabaseUrl ? hostnameFromUrl(supabaseUrl) : null;
  if (projectHost && hostname === projectHost) return true;
  if (hostname === '127.0.0.1' || hostname === 'localhost') return true;
  if (/^[a-z0-9-]+\.supabase\.co$/.test(hostname)) return true;
  if (/^[a-z0-9-]+\.supabase\.in$/.test(hostname)) return true;
  return false;
}

/** Stored profile URL: this project's avatars path (when userId set) or OAuth CDN. */
export function isValidProfileAvatarUrl(
  url: string | null | undefined,
  userId: string | null,
  supabaseUrl?: string | null,
) {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return false;
  }
  const host = hostnameFromUrl(trimmed);
  if (!host) return false;

  if (isAllowedOAuthAvatarHost(host)) {
    return true;
  }

  const marker = '/storage/v1/object/public/avatars/';
  const index = trimmed.indexOf(marker);
  if (index === -1) return false;
  if (!isSupabaseProjectHost(host, supabaseUrl ?? null)) return false;
  if (!userId) return false;
  const path = trimmed.slice(index + marker.length);
  return isOwnAvatarStoragePath(userId, path);
}

/** Matches DB check for uploads tied to a user folder. */
export function isValidStoredAvatarUrl(
  url: string | null | undefined,
  userId: string,
  supabaseUrl?: string | null,
) {
  return isValidProfileAvatarUrl(url, userId, supabaseUrl);
}