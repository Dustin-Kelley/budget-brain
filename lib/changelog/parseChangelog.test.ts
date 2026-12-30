import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  parseChangelog,
  stripChangelogItemMarkdown,
} from '@/lib/changelog/parseChangelog';

describe('stripChangelogItemMarkdown', () => {
  it('removes trailing PR and hash links', () => {
    const raw =
      'Add changelog page ([abc1234](https://github.com/org/repo/commit/abc))';
    assert.equal(
      stripChangelogItemMarkdown(raw),
      'Add changelog page',
    );
  });
});

describe('parseChangelog', () => {
  it('parses keep-a-changelog and release-please heading styles', () => {
    const md = `# Changelog

## [1.2.0] - 2026-12-30

### Features

- First feature

## [1.3.0](https://github.com/org/repo/compare/v1.2.0...v1.3.0) (2026-01-15)

### Bug Fixes

- Fix login ([deadbeef](https://github.com/org/repo/commit/deadbeef))
`;

    const releases = parseChangelog(md);
    assert.equal(releases.length, 2);
    assert.equal(releases[0]?.version, '1.2.0');
    assert.equal(releases[0]?.date, '2026-12-30');
    assert.equal(releases[0]?.sections[0]?.title, 'Features');
    assert.deepEqual(releases[0]?.sections[0]?.items, ['First feature']);

    assert.equal(releases[1]?.version, '1.3.0');
    assert.equal(releases[1]?.date, '2026-01-15');
    assert.equal(releases[1]?.sections[0]?.title, 'Fixes');
    assert.deepEqual(releases[1]?.sections[0]?.items, ['Fix login']);
  });
});