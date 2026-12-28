import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addCalendarDays,
  fetchExistingLedgerRowsForImport,
  fetchStoredExternalIdsOnAccount,
  importPostedDateRange,
  LEDGER_EXISTING_PAGE_SIZE,
} from './existingLedgerForImport';

test('importPostedDateRange adds buffer around min and max import dates', () => {
  const range = importPostedDateRange(['2026-03-15', '2026-01-02', '2026-02-20']);
  assert.ok(range);
  assert.equal(range.from, addCalendarDays('2026-01-02', -7));
  assert.equal(range.to, addCalendarDays('2026-03-15', 7));
});

test('importPostedDateRange returns null when no valid dates', () => {
  assert.equal(importPostedDateRange([]), null);
  assert.equal(importPostedDateRange(['', 'bad']), null);
});

test('fetchExistingLedgerRowsForImport paginates until a short final page', async () => {
  const total = LEDGER_EXISTING_PAGE_SIZE + 250;
  let offset = 0;
  const supabase = {
    from() {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        gte() {
          return this;
        },
        lte() {
          return this;
        },
        order() {
          return this;
        },
        async range(start: number, end: number) {
          offset = start;
          const count = Math.min(end - start + 1, total - start);
          if (count <= 0) return { data: [], error: null };
          const data = Array.from({ length: count }, (_, i) => ({
            id: `id-${start + i}`,
            posted_at: '2026-01-01',
            amount: -1,
            description: 'x',
            external_id: null,
          }));
          return { data, error: null };
        },
      };
    },
  };

  const rows = await fetchExistingLedgerRowsForImport(
    supabase as never,
    'household',
    'account',
    ['2026-01-01'],
  );

  assert.equal(rows.length, total);
  assert.equal(offset, LEDGER_EXISTING_PAGE_SIZE);
});

test('fetchStoredExternalIdsOnAccount merges every page', async () => {
  const filler = Array.from({ length: LEDGER_EXISTING_PAGE_SIZE - 1 }, () => ({
    external_id: 'filler',
  }));
  const pages = [[...filler, { external_id: 'a' }], [{ external_id: 'b' }, { external_id: 'c' }]];
  let pageIndex = 0;
  const supabase = {
    from() {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        not() {
          return this;
        },
        order() {
          return this;
        },
        async range() {
          const data = pages[pageIndex] ?? [];
          pageIndex += 1;
          return { data, error: null };
        },
      };
    },
  };

  const ids = await fetchStoredExternalIdsOnAccount(
    supabase as never,
    'household',
    'account',
  );
  assert.equal(pageIndex, 2);
  assert.deepEqual([...ids].sort(), ['a', 'b', 'c', 'filler']);
});