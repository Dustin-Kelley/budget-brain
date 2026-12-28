import assert from 'node:assert/strict';
import test from 'node:test';

import type { LedgerImportRow } from './prepareLedgerImport';
import {
  sanitizeLedgerImportRows,
  sanitizeSpendCategoryId,
  spendCategoryIdSet,
} from './sanitizeImportCategories';

test('sanitizeSpendCategoryId drops ids outside the household', () => {
  const allowed = spendCategoryIdSet([{ id: 'a', name: 'Food' }]);
  assert.equal(sanitizeSpendCategoryId('a', allowed), 'a');
  assert.equal(sanitizeSpendCategoryId('evil', allowed), null);
  assert.equal(sanitizeSpendCategoryId(null, allowed), null);
});

test('sanitizeLedgerImportRows clears bad category ids on each row', () => {
  const allowed = spendCategoryIdSet([{ id: 'ok', name: 'Rent' }]);
  const rows: LedgerImportRow[] = [
    {
      rowIndex: 0,
      date: '2026-01-01',
      amountSigned: -10,
      description: 'x',
      categoryLabel: null,
      externalId: null,
      kind: 'expense',
      amount: 10,
      monthNumber: 1,
      year: 2026,
      lineItemId: null,
      duplicateOf: null,
      include: true,
      spendCategoryId: 'bogus',
    },
  ];
  const out = sanitizeLedgerImportRows(rows, allowed);
  assert.equal(out[0]?.spendCategoryId, null);
});