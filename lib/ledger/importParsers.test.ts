import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseBankCsv, parseImportFile, parseOfxOrQfx } from './importParsers';

describe('parseBankCsv', () => {
  it('parses amount, date, and description columns', () => {
    const csv = `Date,Amount,Description
1/5/2026,-42.50,Grocery store
2026-01-10,1200.00,Paycheck`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].postedAt, '2026-01-05');
    assert.equal(rows[0].amount, -42.5);
    assert.equal(rows[1].amount, 1200);
    assert.ok(rows[0].externalId?.includes('#0'));
  });

  it('gives distinct fallback ids for identical same-day rows', () => {
    const csv = `Date,Amount,Description
1/5/2026,-5.00,Starbucks
1/5/2026,-5.00,Starbucks`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 2);
    assert.notEqual(rows[0].externalId, rows[1].externalId);
  });

  it('combines debit and credit into signed amounts', () => {
    const csv = `Posted Date,Debit,Credit,Memo
01/02/2026,15.00,,ATM fee
01/03/2026,,500.00,Refund`;

    const rows = parseBankCsv(csv);
    assert.equal(rows[0].amount, -15);
    assert.equal(rows[1].amount, 500);
  });
});

describe('parseOfxOrQfx', () => {
  it('gives distinct fallback fitids for duplicate-looking txns', () => {
    const ofx = `
<STMTTRN><TRNAMT>-5</TRNAMT><DTPOSTED>20260105</DTPOSTED><NAME>Starbucks</NAME></STMTTRN>
<STMTTRN><TRNAMT>-5</TRNAMT><DTPOSTED>20260105</DTPOSTED><NAME>Starbucks</NAME></STMTTRN>`;
    const rows = parseOfxOrQfx(ofx);
    assert.equal(rows.length, 2);
    assert.notEqual(rows[0].externalId, rows[1].externalId);
  });
});

describe('parseImportFile', () => {
  it('sniffs OFX from extension', () => {
    const rows = parseImportFile(
      'export.qfx',
      '<STMTTRN><TRNAMT>-1</TRNAMT><DTPOSTED>20260101</DTPOSTED><FITID>x</FITID></STMTTRN>',
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].externalId, 'x');
  });
});