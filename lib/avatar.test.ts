import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  avatarStorageObjectPath,
  initialsFromName,
  isAllowedAvatarMime,
  isOwnAvatarStoragePath,
  isValidStoredAvatarUrl,
  publicAvatarStorageUrl,
  resolveUserAvatarUrl,
} from './avatar';

describe('initialsFromName', () => {
  it('uses first and last name initials', () => {
    assert.equal(initialsFromName('Dustin', 'Kelley', 'd@x.com'), 'DK');
  });

  it('falls back to email', () => {
    assert.equal(initialsFromName(null, null, 'a@example.com'), 'A');
  });
});

describe('avatar storage paths', () => {
  it('builds uid-scoped object paths', () => {
    const uid = '11111111-1111-1111-1111-111111111111';
    assert.equal(
      avatarStorageObjectPath(uid, 'abc.webp'),
      `${uid}/abc.webp`,
    );
  });

  it('rejects paths outside the user folder', () => {
    const uid = '11111111-1111-1111-1111-111111111111';
    assert.equal(isOwnAvatarStoragePath(uid, 'other-user/x.webp'), false);
    assert.equal(isOwnAvatarStoragePath(uid, `${uid}/ok.webp`), true);
    assert.equal(isOwnAvatarStoragePath(uid, `${uid}/../evil.webp`), false);
  });

  it('builds public storage URLs', () => {
    const url = publicAvatarStorageUrl(
      'http://127.0.0.1:54321/',
      'uid/photo.webp',
    );
    assert.equal(
      url,
      'http://127.0.0.1:54321/storage/v1/object/public/avatars/uid/photo.webp',
    );
  });
});

describe('resolveUserAvatarUrl', () => {
  const uid = '11111111-1111-1111-1111-111111111111';
  const supabase = 'http://127.0.0.1:54321';

  it('prefers a valid stored profile URL over metadata', () => {
    const stored = publicAvatarStorageUrl(supabase, `${uid}/x.webp`);
    const resolved = resolveUserAvatarUrl(
      stored,
      { picture: 'https://lh3.googleusercontent.com/a/default' },
      uid,
      supabase,
    );
    assert.equal(resolved, stored);
  });

  it('ignores an invalid profile URL and uses OAuth metadata', () => {
    const resolved = resolveUserAvatarUrl(
      'https://cdn.example/photo.jpg',
      { picture: 'https://lh3.googleusercontent.com/a/default' },
      uid,
      supabase,
    );
    assert.equal(resolved, 'https://lh3.googleusercontent.com/a/default');
  });

  it('falls back to metadata', () => {
    const resolved = resolveUserAvatarUrl(
      null,
      { picture: 'https://lh3.googleusercontent.com/a/default' },
      uid,
      supabase,
    );
    assert.equal(resolved, 'https://lh3.googleusercontent.com/a/default');
  });
});

describe('isAllowedAvatarMime', () => {
  it('allows jpeg, png, webp only', () => {
    assert.equal(isAllowedAvatarMime('image/jpeg'), true);
    assert.equal(isAllowedAvatarMime('image/gif'), false);
  });
});

describe('isValidStoredAvatarUrl', () => {
  const uid = '11111111-1111-1111-1111-111111111111';

  it('rejects foreign hosts and paths', () => {
    const supabase = 'http://127.0.0.1:54321';
    assert.equal(
      isValidStoredAvatarUrl('https://evil.example/a.jpg', uid, supabase),
      false,
    );
    const ok = publicAvatarStorageUrl(supabase, `${uid}/x.webp`);
    assert.equal(isValidStoredAvatarUrl(ok, uid, supabase), true);
    assert.equal(
      isValidStoredAvatarUrl(
        `${supabase}/storage/v1/object/public/avatars/other/x.webp`,
        uid,
        supabase,
      ),
      false,
    );
    assert.equal(
      isValidStoredAvatarUrl(
        'https://evil.example/storage/v1/object/public/avatars/' +
          `${uid}/x.webp`,
        uid,
        supabase,
      ),
      false,
    );
    assert.equal(
      isValidStoredAvatarUrl(
        'https://lh3.googleusercontent.com/a/default',
        uid,
        supabase,
      ),
      true,
    );
  });
});