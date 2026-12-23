import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findRecentTemplateMonth } from '@/lib/budget/month';

describe('findRecentTemplateMonth', () => {
  it('picks the latest planned month before the target', () => {
    const picked = findRecentTemplateMonth(
      [
        { year: 2026, month: 1 },
        { year: 2026, month: 3 },
        { year: 2025, month: 12 },
      ],
      2026,
      6,
    );
    assert.equal(picked?.param, 'March-2026');
  });

  it('skips the immediately previous calendar month when it has no plan', () => {
    const picked = findRecentTemplateMonth(
      [{ year: 2026, month: 1 }, { year: 2026, month: 2 }],
      2026,
      4,
    );
    assert.equal(picked?.param, 'February-2026');
  });

  it('returns null when nothing is earlier', () => {
    assert.equal(
      findRecentTemplateMonth([{ year: 2026, month: 5 }], 2026, 5),
      null,
    );
  });
});