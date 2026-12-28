'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState, useTransition } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import {
  commitLedgerImportChunk,
  fetchLedgerImportContext,
  finalizeLedgerImportBatch,
} from '@/app/mutations/importLedgerFile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { COLUMN_ROLE_LABELS } from '@/lib/import/detectFormat';
import { analyzeCsvText, parseCsvWithMapping } from '@/lib/import/parseCsv';
import type {
  ColumnMapping,
  CsvColumnRole,
  DetectedCsvFormat,
  NormalizedImportRow,
} from '@/lib/import/types';
import {
  filterAlreadyStoredByExternalId,
  prepareLedgerImportRows,
  type LedgerImportRow,
} from '@/lib/ledger/prepareLedgerImport';
import {
  COMMIT_CHUNK_ROWS,
  MAX_WIZARD_FILE_BYTES,
  MAX_WIZARD_IMPORT_ROWS,
} from '@/lib/ledger/importLimits';
import { sanitizeSpendCategoryId } from '@/lib/ledger/sanitizeImportCategories';
import { formatCurrency } from '@/lib/ledger/constants';
import { parseImportFile } from '@/lib/ledger/importParsers';

type Step = 'upload' | 'map' | 'account' | 'preview' | 'done';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const ROLES = Object.keys(COLUMN_ROLE_LABELS) as CsvColumnRole[];
type AccountOption = { id: string; name: string; institution: string | null };
type CategoryOption = { id: string; name: string };

export function CsvImportWizard({
  accounts,
  spendCategories,
}: {
  accounts: AccountOption[];
  spendCategories: CategoryOption[];
}) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<Step>('upload');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [filename, setFilename] = useState('');
  const [csvText, setCsvText] = useState('');
  const [isOfx, setIsOfx] = useState(false);
  const [format, setFormat] = useState<DetectedCsvFormat | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [parsedRows, setParsedRows] = useState<NormalizedImportRow[]>([]);
  const [rows, setRows] = useState<LedgerImportRow[]>([]);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [defaultCategoryId, setDefaultCategoryId] = useState('none');
  const [importedCount, setImportedCount] = useState(0);

  const summary = useMemo(() => {
    const included = rows.filter((r) => r.include && !r.duplicateOf);
    const duplicates = rows.filter((r) => r.duplicateOf);
    return {
      toImport: included.length,
      duplicates: duplicates.length,
      unassigned: included.filter((r) => !r.spendCategoryId).length,
    };
  }, [rows]);

  const spendOnly = spendCategories.filter((c) => c.name !== 'Income');

  const onFile = useCallback(async (file: File | null) => {
    if (!file) return;
    setError(null);
    const lower = file.name.toLowerCase();
    const ofx = lower.endsWith('.ofx') || lower.endsWith('.qfx');
    if (!ofx && !lower.endsWith('.csv')) {
      setError('Upload a .csv, .ofx, or .qfx file.');
      return;
    }
    if (file.size > MAX_WIZARD_FILE_BYTES) {
      setError('That file is too large. Try exporting a shorter date range.');
      return;
    }

    const text = await file.text();
    if (!ofx && text.split('\n').length > MAX_WIZARD_IMPORT_ROWS) {
      setError('That file has too many rows. Export a shorter date range.');
      return;
    }
    setFilename(file.name);
    setCsvText(text);
    setIsOfx(ofx);

    try {
      if (ofx) {
        const parsed = parseImportFile(file.name, text);
        const normalized: NormalizedImportRow[] = parsed.map((row, rowIndex) => ({
          rowIndex,
          date: row.postedAt,
          amountSigned: row.amount,
          description: row.description,
          categoryLabel: null,
          externalId: row.externalId ?? null,
        }));
        setParsedRows(normalized);
        setStep('account');
        return;
      }

      const analyzed = analyzeCsvText(text);
      setFormat(analyzed.format);
      setMapping(analyzed.format.mapping);
      setParsedRows(analyzed.previewRows);
      setStep('map');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that file.');
    }
  }, []);

  function applyMapping() {
    setError(null);
    try {
      setParsedRows(parseCsvWithMapping(csvText, mapping));
      setStep('account');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Check your column mapping.');
    }
  }

  function loadPreview() {
    setError(null);
    if (!accountId) {
      setError('Choose an account.');
      return;
    }
    const defaultSpend =
      defaultCategoryId !== 'none' ? defaultCategoryId : null;

    startTransition(async () => {
      try {
        const ctxResult = await fetchLedgerImportContext(
          accountId,
          parsedRows.map((row) => row.date),
        );
        if (!ctxResult.ok) {
          setError(ctxResult.error);
          return;
        }
        const { ctx } = ctxResult;
        const allowed = new Set(ctx.spendCategories.map((c) => c.id));
        const safeDefault = sanitizeSpendCategoryId(defaultSpend, allowed);
        let prepared = prepareLedgerImportRows(
          parsedRows,
          ctx.existing,
          ctx.spendCategories,
          ctx.incomeCategoryId,
          safeDefault,
        );
        prepared = filterAlreadyStoredByExternalId(
          prepared,
          new Set(ctx.storedExternalIds),
        );
        if (prepared.length > MAX_WIZARD_IMPORT_ROWS) {
          setError('That file has too many rows. Export a shorter date range.');
          return;
        }
        setRows(prepared);
        setStep('preview');
      } catch (cause) {
        const message =
          cause instanceof Error && cause.message.includes('Body exceeded')
            ? 'That preview is too large for one request. Try fewer rows or a shorter export.'
            : 'Could not load import preview. Check your connection and try again.';
        setError(message);
      }
    });
  }

  function toggleRow(rowIndex: number) {
    setRows((current) =>
      current.map((row) => {
        if (row.rowIndex !== rowIndex || row.duplicateOf) return row;
        return { ...row, include: !row.include };
      }),
    );
  }

  function commit() {
    setError(null);
    const toSend = rows.filter((r) => r.include && !r.duplicateOf);
    const duplicateSkipCount = rows.filter((r) => r.duplicateOf).length;

    startTransition(async () => {
      const accumulated: { id: string; updated_at: string | null }[] = [];
      let skipped = duplicateSkipCount;
      let failMessage: string | null = null;

      try {
        for (let i = 0; i < toSend.length; i += COMMIT_CHUNK_ROWS) {
          const chunk = toSend.slice(i, i + COMMIT_CHUNK_ROWS);
          const chunkResult = await commitLedgerImportChunk({
            accountId,
            rows: chunk,
          });
          if (chunkResult.error) {
            failMessage = chunkResult.error;
            break;
          }
          skipped += chunkResult.skippedInChunk;
          accumulated.push(...chunkResult.inserted);
        }

        if (accumulated.length === 0) {
          setError(failMessage ?? 'Nothing new was imported.');
          return;
        }

        const finalized = await finalizeLedgerImportBatch({
          accountId,
          filename,
          transactions: accumulated,
          skippedDuplicates: skipped,
          partial: Boolean(failMessage),
        });

        setImportedCount(finalized.imported ?? accumulated.length);

        if (finalized.error) {
          const chunkPart = failMessage
            ? `Import stopped partway (${accumulated.length} saved). ${failMessage} `
            : `${accumulated.length} transaction(s) were saved. `;
          setError(
            `${chunkPart}Could not create an undo batch: ${finalized.error} Those rows are in your ledger without batch undo in Activity.`,
          );
          setStep('done');
          return;
        }

        if (failMessage) {
          setError(
            `Import stopped partway (${accumulated.length} saved). Undo the batch from Activity. ${failMessage}`,
          );
        }
        setStep('done');
      } catch (cause) {
        const message =
          cause instanceof Error && cause.message.includes('Body exceeded')
            ? 'That import is too large for one step. We save in batches — try again or use a smaller file.'
            : 'Import failed before finishing. If some rows saved, undo from Activity.';
        if (accumulated.length > 0) {
          try {
            const rescued = await finalizeLedgerImportBatch({
              accountId,
              filename,
              transactions: accumulated,
              skippedDuplicates: skipped,
              partial: true,
            });
            setImportedCount(rescued.imported ?? accumulated.length);
            if (rescued.error) {
              setError(
                `${message} ${accumulated.length} saved. Could not create an undo batch: ${rescued.error}`,
              );
            } else {
              setError(
                `${message} ${accumulated.length} transaction(s) were saved — undo from Activity.`,
              );
            }
            setStep('done');
            return;
          } catch {
            // fall through
          }
        }
        setError(message);
      }
    });
  }

  if (accounts.length === 0) {
    return (
      <div className='bb-card px-5 py-8 text-[14px] text-[var(--bb-sub)]'>
        Add an account on{' '}
        <Link href='/accounts' className='text-[var(--bb-accent)] underline underline-offset-2'>
          Accounts
        </Link>{' '}
        before importing transactions.
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <StepHeader step={step} />

      <AnimatePresence mode='wait'>
        <motion.div
          key={step}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: EASE_OUT }}
        >
          {step === 'upload' ? (
            <UploadStep onFile={onFile} error={error} />
          ) : null}
          {step === 'map' && format ? (
            <MapStep
              format={format}
              mapping={mapping}
              pending={pending}
              onMappingChange={setMapping}
              onBack={() => setStep('upload')}
              onContinue={applyMapping}
            />
          ) : null}
          {step === 'account' ? (
            <AccountStep
              accounts={accounts}
              accountId={accountId}
              spendCategories={spendOnly}
              defaultCategoryId={defaultCategoryId}
              rowCount={parsedRows.length}
              pending={pending}
              onAccountChange={setAccountId}
              onCategoryChange={setDefaultCategoryId}
              onBack={() => setStep(isOfx ? 'upload' : 'map')}
              onContinue={loadPreview}
            />
          ) : null}
          {step === 'preview' ? (
            <PreviewStep
              rows={rows}
              summary={summary}
              pending={pending}
              onBack={() => setStep('account')}
              onToggle={toggleRow}
              onCommit={commit}
            />
          ) : null}
          {step === 'done' ? (
            <DoneStep count={importedCount} filename={filename} />
          ) : null}
        </motion.div>
      </AnimatePresence>

      {error && step !== 'upload' ? (
        <p className='text-[13px] text-[var(--bb-danger)]' role='status'>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function StepHeader({ step }: { step: Step }) {
  const labels: Record<Step, string> = {
    upload: 'Upload',
    map: 'Map',
    account: 'Account',
    preview: 'Review',
    done: 'Done',
  };
  const order: Step[] = ['upload', 'map', 'account', 'preview', 'done'];
  const index = order.indexOf(step);

  return (
    <ol className='flex flex-wrap gap-2 text-[12px] text-[var(--bb-dim)]'>
      {order.map((key, i) => (
        <li
          key={key}
          className={
            i <= index
              ? 'font-medium text-[var(--bb-accent)]'
              : 'text-[var(--bb-dim)]'
          }
        >
          {labels[key]}
          {i < order.length - 1 ? (
            <span className='mx-1.5 text-[var(--bb-line)]'>/</span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function UploadStep({
  onFile,
  error,
}: {
  onFile: (file: File | null) => void;
  error: string | null;
}) {
  return (
    <label className='bb-card group flex cursor-pointer flex-col items-center gap-3 border border-dashed border-[var(--bb-line)] px-6 py-12 text-center transition-colors hover:border-[var(--bb-accent)]/50'>
      <span className='text-[15px] font-semibold text-[var(--bb-text)]'>
        Drop a file here or tap to browse
      </span>
      <span className='max-w-md text-[13px] text-[var(--bb-sub)]'>
        CSV, OFX, or QFX. We recognize YNAB, Monarch, Mint, Chase, and generic bank columns.
      </span>
      <Input
        type='file'
        accept='.csv,.ofx,.qfx,text/csv'
        className='sr-only'
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
      />
      {error ? (
        <p className='text-[13px] text-[var(--bb-danger)]' role='status'>
          {error}
        </p>
      ) : null}
    </label>
  );
}

function MapStep({
  format,
  mapping,
  pending,
  onMappingChange,
  onBack,
  onContinue,
}: {
  format: DetectedCsvFormat;
  mapping: ColumnMapping;
  pending: boolean;
  onMappingChange: (next: ColumnMapping) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className='bb-card flex flex-col gap-4 p-4 sm:p-5'>
      <p className='text-[14px] text-[var(--bb-text)]'>
        Detected <span className='font-medium'>{format.label}</span>.
      </p>
      <div className='overflow-x-auto'>
        <table className='w-full min-w-[520px] text-left text-[13px]'>
          <thead>
            <tr className='border-b border-[var(--bb-line)] text-[var(--bb-dim)]'>
              <th className='py-2 pr-3 font-medium'>CSV column</th>
              <th className='py-2 font-medium'>Maps to</th>
            </tr>
          </thead>
          <tbody>
            {format.headers.map((header: string, index: number) => (
              <tr key={`${header}-${index}`} className='border-b border-[var(--bb-line)]/60'>
                <td className='py-2.5 pr-3 text-[var(--bb-text)]'>
                  {header || `Column ${index + 1}`}
                </td>
                <td className='py-2.5'>
                  <Select
                    value={mapping[index] ?? 'skip'}
                    onValueChange={(role) => {
                      onMappingChange({
                        ...mapping,
                        [index]: role as CsvColumnRole,
                      });
                    }}
                  >
                    <SelectTrigger className='w-full max-w-[240px]'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {COLUMN_ROLE_LABELS[role]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className='flex flex-wrap justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onBack}>
          Back
        </Button>
        <Button type='button' disabled={pending} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </div>
  );
}

function AccountStep({
  accounts,
  accountId,
  spendCategories,
  defaultCategoryId,
  rowCount,
  pending,
  onAccountChange,
  onCategoryChange,
  onBack,
  onContinue,
}: {
  accounts: AccountOption[];
  accountId: string;
  spendCategories: CategoryOption[];
  defaultCategoryId: string;
  rowCount: number;
  pending: boolean;
  onAccountChange: (id: string) => void;
  onCategoryChange: (id: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  return (
    <div className='bb-card flex flex-col gap-4 p-4 sm:p-5'>
      <p className='text-[14px] text-[var(--bb-sub)]'>
        Imported rows attach to one ledger account. We match CSV category names to your
        spend categories when we can.
      </p>
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <span className='bb-kicker'>Account</span>
          <Select value={accountId} onValueChange={onAccountChange}>
            <SelectTrigger className='w-full bg-[var(--bb-surface-2)]'>
              <SelectValue placeholder='Choose account' />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name}
                  {account.institution ? ` · ${account.institution}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className='flex flex-col gap-1.5'>
          <span className='bb-kicker'>Default spend category</span>
          <Select value={defaultCategoryId} onValueChange={onCategoryChange}>
            <SelectTrigger className='w-full bg-[var(--bb-surface-2)]'>
              <SelectValue placeholder='Uncategorized' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='none'>Uncategorized</SelectItem>
              {spendCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className='flex flex-wrap justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onBack}>
          Back
        </Button>
        <Button type='button' disabled={pending} onClick={onContinue}>
          Preview {rowCount} rows
        </Button>
      </div>
    </div>
  );
}

function PreviewStep({
  rows,
  summary,
  pending,
  onBack,
  onToggle,
  onCommit,
}: {
  rows: LedgerImportRow[];
  summary: { toImport: number; duplicates: number; unassigned: number };
  pending: boolean;
  onBack: () => void;
  onToggle: (rowIndex: number) => void;
  onCommit: () => void;
}) {
  const preview = rows.slice(0, 40);

  return (
    <div className='flex flex-col gap-4'>
      <div className='bb-card grid gap-3 p-4 sm:grid-cols-3 sm:p-5'>
        <SummaryStat label='Ready to import' value={String(summary.toImport)} />
        <SummaryStat label='Duplicates skipped' value={String(summary.duplicates)} />
        <SummaryStat label='Uncategorized' value={String(summary.unassigned)} />
      </div>

      <div className='bb-card overflow-hidden'>
        <div className='max-h-[min(52vh,420px)] overflow-auto'>
          <table className='w-full min-w-[640px] text-left text-[13px]'>
            <thead className='sticky top-0 bg-[var(--bb-card)]'>
              <tr className='border-b border-[var(--bb-line)] text-[var(--bb-dim)]'>
                <th className='px-3 py-2 font-medium'> </th>
                <th className='px-3 py-2 font-medium'>Date</th>
                <th className='px-3 py-2 font-medium'>Description</th>
                <th className='px-3 py-2 font-medium'>Amount</th>
                <th className='px-3 py-2 font-medium'>Category</th>
              </tr>
            </thead>
            <tbody>
              {preview.map((row) => (
                <tr
                  key={row.rowIndex}
                  className={
                    row.duplicateOf ? 'opacity-50' : row.include ? '' : 'opacity-60'
                  }
                >
                  <td className='px-3 py-2'>
                    <input
                      type='checkbox'
                      disabled={Boolean(row.duplicateOf)}
                      checked={row.include && !row.duplicateOf}
                      onChange={() => onToggle(row.rowIndex)}
                      aria-label={`Include row ${row.rowIndex + 1}`}
                    />
                  </td>
                  <td className='px-3 py-2 whitespace-nowrap'>{row.date}</td>
                  <td className='max-w-[200px] truncate px-3 py-2'>
                    {row.description}
                    {row.duplicateOf ? (
                      <span className='ml-2 text-[11px] text-[var(--bb-dim)]'>Duplicate</span>
                    ) : null}
                  </td>
                  <td className='bb-nums px-3 py-2 whitespace-nowrap'>
                    {row.amountSigned < 0 ? '−' : '+'}
                    {formatCurrency(row.amount)}
                  </td>
                  <td className='max-w-[160px] truncate px-3 py-2 text-[var(--bb-sub)]'>
                    {row.spendCategoryId
                      ? row.categoryLabel ?? 'Matched'
                      : row.categoryLabel ?? 'Uncategorized'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > preview.length ? (
          <p className='border-t border-[var(--bb-line)] px-3 py-2 text-[12px] text-[var(--bb-dim)]'>
            Showing first {preview.length} of {rows.length} rows.
          </p>
        ) : null}
      </div>

      <div className='flex flex-wrap justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onBack}>
          Back
        </Button>
        <Button type='button' disabled={pending || summary.toImport === 0} onClick={onCommit}>
          Import {summary.toImport} transaction{summary.toImport === 1 ? '' : 's'}
        </Button>
      </div>
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className='text-[12px] text-[var(--bb-dim)]'>{label}</div>
      <div className='bb-nums mt-0.5 text-[18px] font-semibold text-[var(--bb-text)]'>{value}</div>
    </div>
  );
}

function DoneStep({ count, filename }: { count: number; filename: string }) {
  return (
    <div className='bb-card flex flex-col gap-4 p-6 text-center sm:p-8'>
      <p className='text-[17px] font-semibold text-[var(--bb-text)]'>
        Imported {count} transaction{count === 1 ? '' : 's'}
      </p>
      <p className='text-[14px] text-[var(--bb-sub)]'>
        From {filename}. Undo the whole batch from{' '}
        <Link href='/activity' className='text-[var(--bb-accent)] underline underline-offset-2'>
          Activity
        </Link>
        .
      </p>
      <div className='flex flex-wrap justify-center gap-2 pt-2'>
        <Button asChild variant='outline'>
          <Link href='/accounts'>Accounts</Link>
        </Button>
        <Button asChild>
          <Link href='/transactions/import'>Import another file</Link>
        </Button>
      </div>
    </div>
  );
}