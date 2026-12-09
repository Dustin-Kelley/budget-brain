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
  it('prefers the profile row over metadata', () => {
    const resolved = resolveUserAvatarUrl(
      'https://cdn.example/photo.jpg',
      { picture: 'https://oauth.example/p.jpg' },
    );
    assert.equal(resolved, 'https://cdn.example/photo.jpg');
  });

  it('falls back to metadata', () => {
    const resolved = resolveUserAvatarUrl(null, {
      picture: 'https://oauth.example/p.jpg',
    });
    assert.equal(resolved, 'https://oauth.example/p.jpg');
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
    assert.equal(isValidStoredAvatarUrl('https://evil.example/a.jpg', uid), false);
    const ok = publicAvatarStorageUrl('http://127.0.0.1:54321', `${uid}/x.webp`);
    assert.equal(isValidStoredAvatarUrl(ok, uid), true);
    assert.equal(
      isValidStoredAvatarUrl(
        'http://127.0.0.1:54321/storage/v1/object/public/avatars/other/x.webp',
        uid,
      ),
      false,
    );
  });
});