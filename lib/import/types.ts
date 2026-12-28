export type CsvColumnRole =
  | 'date'
  | 'description'
  | 'amount'
  | 'debit'
  | 'credit'
  | 'category'
  | 'categoryGroup'
  | 'merchant'
  | 'externalId'
  | 'skip';

export type CsvFormatId = 'ynab' | 'monarch' | 'mint' | 'generic' | 'custom';

export type ColumnMapping = Record<number, CsvColumnRole>;

export type DetectedCsvFormat = {
  id: CsvFormatId;
  label: string;
  mapping: ColumnMapping;
  headers: string[];
  normalizedHeaders: string[];
};

export type NormalizedImportRow = {
  rowIndex: number;
  date: string;
  /** Signed: negative outflow, positive inflow. */
  amountSigned: number;
  description: string;
  categoryLabel: string | null;
  externalId: string | null;
};

export type ImportRowKind = 'expense' | 'income';

export type PreparedImportRow = NormalizedImportRow & {
  kind: ImportRowKind;
  /** Positive amount stored on the transaction row. */
  amount: number;
  monthNumber: number;
  year: number;
  lineItemId: string | null;
  duplicateOf: 'external_id' | 'fingerprint' | null;
  include: boolean;
};

export type ExistingTransactionForDedupe = {
  id: string;
  date: string | null;
  amount: number;
  description: string | null;
  type: string | null;
  external_id: string | null;
};

export type LineItemForMatch = {
  id: string;
  name: string;
  categoryName: string;
  month: number;
  year: number;
};

export type ImportBatchSnapshot = {
  filename: string;
  imported: number;
  skipped_duplicates: number;
  /** When true, transaction ids refer to ledger_transactions. */
  ledger?: boolean;
  transactions: Array<{
    id: string;
    updated_at: string | null;
  }>;
  /** Import stopped before all selected rows were written. */
  partial?: boolean;
};