import { normalizeHeader } from './csvCore';
import type { ColumnMapping, CsvColumnRole, DetectedCsvFormat } from './types';

function roleMap(headers: string[], assignments: Array<[string[], CsvColumnRole]>): ColumnMapping {
  const normalized = headers.map(normalizeHeader);
  const mapping: ColumnMapping = {};
  for (let i = 0; i < normalized.length; i++) {
    mapping[i] = 'skip';
  }
  for (const [candidates, role] of assignments) {
    const idx = normalized.findIndex((h) => candidates.includes(h));
    if (idx >= 0) mapping[idx] = role;
  }
  return mapping;
}

function has(headers: string[], ...candidates: string[]) {
  const set = new Set(headers.map(normalizeHeader));
  return candidates.some((c) => set.has(c));
}

export function detectCsvFormat(headers: string[]): DetectedCsvFormat {
  const normalizedHeaders = headers.map(normalizeHeader);

  if (
    has(headers, 'outflow', 'inflow') &&
    has(headers, 'date', 'payee')
  ) {
    return {
      id: 'ynab',
      label: 'YNAB register',
      headers,
      normalizedHeaders,
      mapping: roleMap(headers, [
        [['date'], 'date'],
        [['payee', 'description'], 'description'],
        [['categorygroupcategory', 'category'], 'category'],
        [['categorygroup'], 'categoryGroup'],
        [['memo'], 'description'],
        [['outflow'], 'debit'],
        [['inflow'], 'credit'],
        [['account'], 'skip'],
        [['cleared', 'flag'], 'skip'],
      ]),
    };
  }

  if (
    has(headers, 'amount') &&
    (has(headers, 'transactiondate') || has(headers, 'postdate')) &&
    (has(headers, 'details') || has(headers, 'description'))
  ) {
    return {
      id: 'generic',
      label: 'Chase / bank export',
      headers,
      normalizedHeaders,
      mapping: roleMap(headers, [
        [['transactiondate', 'postdate', 'date'], 'date'],
        [['details', 'description'], 'description'],
        [['amount'], 'amount'],
        [['category'], 'category'],
        [['type', 'memo'], 'skip'],
      ]),
    };
  }

  if (
    has(headers, 'merchant') &&
    has(headers, 'amount') &&
    has(headers, 'category')
  ) {
    return {
      id: 'monarch',
      label: 'Monarch Money',
      headers,
      normalizedHeaders,
      mapping: roleMap(headers, [
        [['date', 'transactiondate', 'posteddate'], 'date'],
        [['merchant', 'description', 'name'], 'description'],
        [['category'], 'category'],
        [['amount'], 'amount'],
        [['notes', 'memo'], 'skip'],
        [['accountname', 'account'], 'skip'],
        [['id', 'transactionid'], 'externalId'],
      ]),
    };
  }

  if (
    has(headers, 'transactiontype') ||
    (has(headers, 'description') && has(headers, 'originaldescription'))
  ) {
    return {
      id: 'mint',
      label: 'Mint / Intuit export',
      headers,
      normalizedHeaders,
      mapping: roleMap(headers, [
        [['date'], 'date'],
        [['description', 'originaldescription'], 'description'],
        [['amount'], 'amount'],
        [['category'], 'category'],
        [['transactiontype'], 'skip'],
        [['accountname'], 'skip'],
        [['labels', 'notes'], 'skip'],
      ]),
    };
  }

  return {
    id: 'generic',
    label: 'Bank / spreadsheet',
    headers,
    normalizedHeaders,
    mapping: roleMap(headers, [
      [['date', 'postedat', 'posteddate', 'transactiondate'], 'date'],
      [['amount', 'value'], 'amount'],
      [['debit', 'withdrawal', 'outflow'], 'debit'],
      [['credit', 'deposit', 'inflow'], 'credit'],
      [
        ['description', 'memo', 'name', 'payee', 'merchant', 'details'],
        'description',
      ],
      [['merchant', 'payee'], 'merchant'],
      [['category'], 'category'],
      [['id', 'transactionid', 'fitid', 'externalid'], 'externalId'],
    ]),
  };
}

export const COLUMN_ROLE_LABELS: Record<CsvColumnRole, string> = {
  date: 'Date',
  description: 'Description / payee',
  amount: 'Amount',
  debit: 'Debit / outflow',
  credit: 'Credit / inflow',
  category: 'Category',
  categoryGroup: 'Category group',
  merchant: 'Merchant',
  externalId: 'Transaction ID',
  skip: 'Ignore',
};