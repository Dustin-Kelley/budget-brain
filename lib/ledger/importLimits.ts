/** Wizard upload cap (client + server). */
export const MAX_WIZARD_IMPORT_ROWS = 10_000;
export const MAX_WIZARD_FILE_BYTES = 8_000_000;

/** Quick import on Accounts (single server action body). */
export const QUICK_IMPORT_MAX_BYTES = 900_000;

/** Rows per commitLedgerImportChunk server action (stay under ~1 MB body). */
export const COMMIT_CHUNK_ROWS = 120;