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
    assert.equal(rows[0].description, 'Grocery store');
    assert.equal(rows[1].postedAt, '2026-01-10');
    assert.equal(rows[1].amount, 1200);
    assert.equal(rows[1].description, 'Paycheck');
    assert.ok(rows[0].externalId?.startsWith('csv-'));
  });

  it('combines debit and credit into signed amounts', () => {
    const csv = `Posted Date,Debit,Credit,Memo
01/02/2026,15.00,,ATM fee
01/03/2026,,500.00,Refund`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].amount, -15);
    assert.equal(rows[0].description, 'ATM fee');
    assert.equal(rows[1].amount, 500);
    assert.equal(rows[1].description, 'Refund');
  });

  it('reads quoted cells with commas', () => {
    const csv = `date,amount,description
2026-02-01,-10.00,"Coffee, tea, pastry"`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].description, 'Coffee, tea, pastry');
  });

  it('keeps two identical rows with distinct synthetic ids', () => {
    const csv = `date,amount,description
2026-02-01,-5.00,STARBUCKS
2026-02-01,-5.00,STARBUCKS`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 2);
    assert.notEqual(rows[0].externalId, rows[1].externalId);
    assert.match(rows[0].externalId ?? '', /-0$/);
    assert.match(rows[1].externalId ?? '', /-1$/);
  });

  it('prefers Description over Details when both exist', () => {
    const csv = `Details,Posting Date,Description,Amount
DEBIT,01/15/2026,Real memo,-12.34`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].postedAt, '2026-01-15');
    assert.equal(rows[0].description, 'Real memo');
  });

  it('keeps occurrence suffix when description is very long', () => {
    const long = 'X'.repeat(200);
    const csv = `date,amount,description
2026-02-01,-1.00,${long}
2026-02-01,-1.00,${long}`;

    const rows = parseBankCsv(csv);
    assert.equal(rows.length, 2);
    assert.notEqual(rows[0].externalId, rows[1].externalId);
    assert.match(rows[0].externalId ?? '', /-0$/);
    assert.match(rows[1].externalId ?? '', /-1$/);
  });

  it('uses transaction id when present', () => {
    const csv = `date,amount,description,transactionid
2026-02-01,-3.00,Fee,abc-123`;

    const rows = parseBankCsv(csv);
    assert.equal(rows[0].externalId, 'abc-123');
  });
});

describe('parseOfxOrQfx', () => {
  it('parses STMTTRN blocks', () => {
    const ofx = `
<OFX>
<STMTTRN>
<TRNAMT>-88.00</TRNAMT>
<DTPOSTED>20260115120000</DTPOSTED>
<FITID>wf-1</FITID>
<NAME>Coffee shop</NAME>
</STMTTRN>
<STMTTRN>
<TRNAMT>2000.00</TRNAMT>
<DTPOSTED>20260120120000</DTPOSTED>
<FITID>wf-2</FITID>
<NAME>Employer</NAME>
<MEMO>Direct deposit</MEMO>
</STMTTRN>
</OFX>`;

    const rows = parseOfxOrQfx(ofx);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].amount, -88);
    assert.equal(rows[0].postedAt, '2026-01-15');
    assert.equal(rows[0].externalId, 'wf-1');
    assert.equal(rows[1].description, 'Employer — Direct deposit');
  });
});

describe('parseImportFile', () => {
  it('sniffs OFX from extension', () => {
    const rows = parseImportFile(
      'export.qfx',
      '<STMTTRN><TRNAMT>-1</TRNAMT><DTPOSTED>20260101</DTPOSTED><FITID>x</FITID></STMTTRN>',
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].amount, -1);
  });
});