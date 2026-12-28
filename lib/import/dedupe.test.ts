import assert from 'node:assert/strict';
import test from 'node:test';

import { markDuplicates, transactionFingerprint } from './dedupe';
import type { PreparedImportRow } from './types';

test('transactionFingerprint matches normalized descriptions', () => {
  const a = transactionFingerprint({
    date: '2025-01-02',
    amount: 12.5,
    kind: 'expense',
    description: 'Coffee  Shop',
  });
  const b = transactionFingerprint({
    date: '2025-01-02',
    amount: 12.5,
    kind: 'expense',
    description: 'coffee shop',
  });
  assert.equal(a, b);
});

test('markDuplicates skips external_id and fingerprint matches', () => {
  const rows: PreparedImportRow[] = [
    {
      rowIndex: 0,
      date: '2025-01-02',
      amountSigned: -10,
      description: 'Lunch',
      categoryLabel: null,
      externalId: 'bank-1',
      kind: 'expense',
      amount: 10,
      monthNumber: 1,
      year: 2025,
      lineItemId: null,
      duplicateOf: null,
      include: true,
    },
    {
      rowIndex: 1,
      date: '2025-01-03',
      amountSigned: -5,
      description: 'Snack',
      categoryLabel: null,
      externalId: 'csv-new',
      kind: 'expense',
      amount: 5,
      monthNumber: 1,
      year: 2025,
      lineItemId: null,
      duplicateOf: null,
      include: true,
    },
  ];

  const marked = markDuplicates(rows, [
    {
      id: 'x',
      date: '2025-01-02',
      amount: 10,
      description: 'Lunch',
      type: 'expense',
      external_id: 'bank-1',
    },
    {
      id: 'y',
      date: '2025-01-03',
      amount: 5,
      description: 'Snack',
      type: 'expense',
      external_id: null,
    },
  ]);

  assert.equal(marked[0].duplicateOf, 'external_id');
  assert.equal(marked[0].include, false);
  assert.equal(marked[1].duplicateOf, 'fingerprint');
});