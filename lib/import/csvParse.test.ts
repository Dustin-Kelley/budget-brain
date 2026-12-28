import assert from 'node:assert/strict';
import test from 'node:test';

import { parseSignedAmount } from './amount';
import { detectCsvFormat } from './detectFormat';
import { analyzeCsvText, parseCsvWithMapping } from './parseCsv';

test('parseSignedAmount handles parentheses and commas', () => {
  assert.equal(parseSignedAmount('(42.50)'), -42.5);
  assert.equal(parseSignedAmount('$1,234.56'), 1234.56);
  assert.equal(parseSignedAmount('-12.00'), -12);
});

test('detectCsvFormat recognizes YNAB register headers', () => {
  const headers = [
    'Account',
    'Flag',
    'Date',
    'Payee',
    'Category Group/Category',
    'Category Group',
    'Category',
    'Memo',
    'Outflow',
    'Inflow',
    'Cleared',
  ];
  const format = detectCsvFormat(headers);
  assert.equal(format.id, 'ynab');
});

test('assignFallbackExternalIds distinguishes identical rows', () => {
  const csv = `Date,Amount,Description
2026-01-05,-5.00,Starbucks
2026-01-05,-5.00,Starbucks`;
  const { format } = analyzeCsvText(csv);
  const rows = parseCsvWithMapping(csv, format.mapping);
  assert.notEqual(rows[0].externalId, rows[1].externalId);
});

test('detectCsvFormat recognizes Chase-style headers', () => {
  const headers = ['Transaction Date', 'Post Date', 'Description', 'Category', 'Type', 'Amount'];
  const format = detectCsvFormat(headers);
  assert.equal(format.label, 'Chase / bank export');
});

test('parseCsvWithMapping reads YNAB outflow as expense', () => {
  const csv = [
    'Date,Payee,Category Group/Category,Memo,Outflow,Inflow',
    '12/15/2025,Grocery Store,Food: Groceries,,45.67,',
    '12/16/2025,Paycheck,Income: Salary,,,2500.00',
  ].join('\n');

  const { format } = analyzeCsvText(csv);
  const rows = parseCsvWithMapping(csv, format.mapping);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].date, '2025-12-15');
  assert.equal(rows[0].amountSigned, -45.67);
  assert.equal(rows[0].categoryLabel, 'Food: Groceries');
  assert.equal(rows[1].amountSigned, 2500);
});