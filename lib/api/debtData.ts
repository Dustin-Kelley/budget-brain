import { parseDebtDraft, type DebtDraft } from '@/lib/debts/input';
import {
  draftFromRecord,
  projectionFor,
  type DebtPaymentRecord,
  type DebtRecord,
} from '@/lib/debts/present';
import { updateLineItem } from './budgetData';
import type { UserDb } from './db';
import { normalizeDebtUpdateBody, DEBT_UPDATE_FIELDS } from './debtPatch';
import { isoTimestamp, unknownField } from './fields';
import { isUuid } from './keys';
import { formatMoney } from './money';
import { notFound, problem, validation, type ApiResult } from './problems';

function requireBudgetWriteForDebtLink(
  scopes: string[] | undefined,
  hasLink: boolean,
): ApiResult | null {
  if (!hasLink) return null;
  if (scopes?.includes('budget:write')) return null;
  return problem(
    403,
    'forbidden',
    'Insufficient scope',
    'Linking or unlinking a budget line item needs budget:write in addition to debts:write.',
  );
}

async function validateDebtLineItemLink(
  db: UserDb,
  debtId: string,
  linkLineItemId: string | null,
  unlinkLineItemId: string | null,
): Promise<ApiResult | null> {
  if (linkLineItemId) {
    const found = await db.sql.query<{ id: string }>(
      `select id from public.line_items where id = $1`,
      [linkLineItemId],
    );
    if (!found.rows[0]) {
      return validation('That budget item was not found.', 'link_line_item_id');
    }
  }
  if (unlinkLineItemId) {
    const item = await db.sql.query<{ debt_id: string | null }>(
      `select debt_id from public.line_items where id = $1`,
      [unlinkLineItemId],
    );
    const row = item.rows[0];
    if (!row) {
      return validation('That budget item was not found.', 'unlink_line_item_id');
    }
    if (row.debt_id !== debtId) {
      return validation(
        'That budget item is not linked to this debt.',
        'unlink_line_item_id',
      );
    }
  }
  return null;
}

async function rollbackDebtPatch(db: UserDb) {
  await db.sql.query('rollback to savepoint debt_patch');
}

type DebtRow = {
  id: string;
  name: string;
  lender: string | null;
  kind: string;
  original_balance: string | number;
  balance: string | number;
  balance_as_of: string;
  apr: string | number;
  term_months: number | null;
  required_payment: string | number;
  planned_payment: string | number | null;
  due_day: number | null;
  start_date: string | null;
  final_payment_date: string | null;
  notes: string | null;
  archived: boolean;
  created_at: string;
  updated_at: string;
};

function asNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined) return 0;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return numeric;
}

function asRecord(row: DebtRow): DebtRecord {
  return {
    id: row.id,
    name: row.name,
    lender: row.lender,
    kind: row.kind,
    originalBalance: asNumber(row.original_balance),
    balance: asNumber(row.balance),
    balanceAsOf: row.balance_as_of,
    apr: asNumber(row.apr),
    termMonths: row.term_months,
    requiredPayment: asNumber(row.required_payment),
    plannedPayment:
      row.planned_payment === null ? null : asNumber(row.planned_payment),
    dueDay: row.due_day,
    startDate: row.start_date,
    finalPaymentDate: row.final_payment_date,
    notes: row.notes,
    archived: row.archived,
  };
}

function moneyText(value: unknown) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return null;
  return value;
}

function plainText(value: unknown) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return null;
  return value;
}

function draftFromBody(
  body: Record<string, unknown>,
  base: DebtDraft | null,
): ApiResult | DebtDraft {
  const extra = unknownField(body, [...DEBT_UPDATE_FIELDS]);
  if (extra) return validation(`Unknown field ${extra}.`, extra);

  const draft: DebtDraft = base
    ? { ...base }
    : {
        name: '',
        lender: '',
        kind: '',
        originalBalance: '',
        balance: '',
        balanceAsOf: '',
        apr: '',
        termMonths: '',
        requiredPayment: '',
        plannedPayment: '',
        dueDay: '',
        startDate: '',
        finalPaymentDate: '',
        notes: '',
        archived: false,
      };

  if ('name' in body) {
    const name = plainText(body.name);
    if (name === null) return validation('Name the debt.', 'name');
    draft.name = name;
  }
  if ('lender' in body) {
    const lender = plainText(body.lender);
    if (lender === null) return validation('Lender must be text.', 'lender');
    draft.lender = lender;
  }
  if ('kind' in body) {
    if (typeof body.kind !== 'string') return validation('Choose a kind of debt.', 'kind');
    draft.kind = body.kind;
  }
  if ('original_balance' in body) {
    const amount = moneyText(body.original_balance);
    if (amount === null) {
      return validation('Send the amount as a decimal string.', 'original_balance');
    }
    draft.originalBalance = amount;
  }
  if ('balance' in body) {
    const amount = moneyText(body.balance);
    if (amount === null) {
      return validation('Send the amount as a decimal string.', 'balance');
    }
    draft.balance = amount;
  }
  if ('balance_as_of' in body) {
    const date = plainText(body.balance_as_of);
    if (date === null) return validation('Enter the date that balance is from.', 'balance_as_of');
    draft.balanceAsOf = date;
  }
  if ('apr' in body) {
    const apr = plainText(body.apr);
    if (apr === null) return validation('Enter an APR from 0 up to 100.', 'apr');
    draft.apr = apr;
  }
  if ('term_months' in body) {
    if (body.term_months === null || body.term_months === '') {
      draft.termMonths = '';
    } else if (typeof body.term_months === 'number' || typeof body.term_months === 'string') {
      draft.termMonths = String(body.term_months);
    } else {
      return validation('Term must be a whole number of months.', 'term_months');
    }
  }
  if ('required_payment' in body) {
    const amount = moneyText(body.required_payment);
    if (amount === null) {
      return validation('Send the amount as a decimal string.', 'required_payment');
    }
    draft.requiredPayment = amount;
  }
  if ('planned_payment' in body) {
    if (body.planned_payment === null) {
      draft.plannedPayment = '';
    } else {
      const amount = moneyText(body.planned_payment);
      if (amount === null) {
        return validation('Send the amount as a decimal string.', 'planned_payment');
      }
      draft.plannedPayment = amount;
    }
  }
  if ('due_day' in body) {
    if (body.due_day === null || body.due_day === '') {
      draft.dueDay = '';
    } else if (typeof body.due_day === 'number' || typeof body.due_day === 'string') {
      draft.dueDay = String(body.due_day);
    } else {
      return validation('Due day must be from 1 to 31.', 'due_day');
    }
  }
  if ('start_date' in body) {
    const date = plainText(body.start_date);
    if (date === null) return validation('Enter a valid first payment date.', 'start_date');
    draft.startDate = date;
  }
  if ('final_payment_date' in body) {
    const date = plainText(body.final_payment_date);
    if (date === null) {
      return validation('Enter a valid final payment date.', 'final_payment_date');
    }
    draft.finalPaymentDate = date;
  }
  if ('notes' in body) {
    const notes = plainText(body.notes);
    if (notes === null) return validation('Notes must be text.', 'notes');
    draft.notes = notes;
  }
  if ('archived' in body) {
    if (typeof body.archived !== 'boolean') {
      return validation('archived must be true or false.', 'archived');
    }
    draft.archived = body.archived;
  }

  return draft;
}

function debtJson(record: DebtRecord, householdId: string, row: DebtRow) {
  return {
    id: record.id,
    household_id: householdId,
    name: record.name,
    lender: record.lender,
    kind: record.kind,
    original_balance: formatMoney(record.originalBalance),
    balance: formatMoney(record.balance),
    balance_as_of: record.balanceAsOf,
    apr: String(record.apr),
    term_months: record.termMonths,
    required_payment: formatMoney(record.requiredPayment),
    planned_payment:
      record.plannedPayment === null ? null : formatMoney(record.plannedPayment),
    due_day: record.dueDay,
    start_date: record.startDate,
    final_payment_date: record.finalPaymentDate,
    notes: record.notes,
    archived: record.archived,
    created_at: isoTimestamp(row.created_at),
    updated_at: isoTimestamp(row.updated_at),
  };
}

async function loadPayments(db: UserDb, debtIds: string[]) {
  const byDebt = new Map<string, DebtPaymentRecord[]>();
  for (const debtId of debtIds) byDebt.set(debtId, []);
  if (debtIds.length === 0) {
    return {
      links: [] as { id: string; debt_id: string; name: string | null }[],
      payments: [] as DebtPaymentRecord[],
      byDebt,
    };
  }
  const links = await db.sql.query<{ id: string; debt_id: string; name: string | null }>(
    `select id, debt_id, name from public.line_items where debt_id = any($1::uuid[])`,
    [debtIds],
  );
  const lineIds = links.rows.map((link) => link.id);
  if (lineIds.length === 0) {
    return { links: links.rows, payments: [] as DebtPaymentRecord[], byDebt };
  }
  const rows = await db.sql.query<{
    id: string;
    amount: string | number | null;
    date: string | null;
    description: string | null;
    type: string | null;
    line_item_id: string | null;
  }>(
    `select id, amount, date::text as date, description, type, line_item_id
     from public.transactions
     where line_item_id = any($1::uuid[])`,
    [lineIds],
  );
  const lineDebt = new Map(links.rows.map((link) => [link.id, link.debt_id]));
  const payments: DebtPaymentRecord[] = [];
  for (const row of rows.rows) {
    if (!row.line_item_id || !row.date) continue;
    if (row.type === 'income') continue;
    const amount = asNumber(row.amount);
    if (amount <= 0) continue;
    const debtId = lineDebt.get(row.line_item_id);
    if (!debtId) continue;
    const payment = {
      id: row.id,
      date: row.date,
      amount,
      description: row.description?.trim() ?? '',
    };
    payments.push(payment);
    byDebt.get(debtId)?.push(payment);
  }
  return { links: links.rows, payments, byDebt };
}

function scheduleJson(
  title: string,
  schedule: ReturnType<typeof projectionFor>['required'],
) {
  return {
    title,
    payoff_date: schedule.payoffDate,
    months: schedule.months,
    pays_off: schedule.paysOff,
    total_interest: schedule.paysOff
      ? formatMoney(schedule.totalInterestCents / 100)
      : null,
    blocked: schedule.blocked,
    rows: schedule.rows.map((row) => ({
      payment_number: row.paymentNumber,
      date: row.date,
      payment: formatMoney(row.paymentCents / 100),
      interest: formatMoney(row.interestCents / 100),
      principal: formatMoney(row.principalCents / 100),
      balance: formatMoney(row.balanceCents / 100),
    })),
  };
}

async function debtDetail(db: UserDb, row: DebtRow): Promise<Record<string, unknown>> {
  const record = asRecord(row);
  const loaded = await loadPayments(db, [record.id]);
  const payments = loaded.byDebt?.get(record.id) ?? [];
  const projection = projectionFor(record, payments);
  const applied = new Map(
    projection.applied.filter((item) => item.id).map((item) => [item.id as string, item]),
  );
  const names = [
    ...new Set(
      loaded.links
        .filter((link) => link.debt_id === record.id)
        .map((link) => link.name?.trim())
        .filter((name): name is string => Boolean(name)),
    ),
  ].sort((a, b) => a.localeCompare(b));

  return {
    ...debtJson(record, db.householdId, row),
    current_balance: formatMoney(projection.currentBalanceCents / 100),
    progress_percent: projection.progressPercent,
    linked_line_items: names,
    payments: payments
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((payment) => {
        const split = applied.get(payment.id);
        return {
          id: payment.id,
          date: payment.date,
          amount: formatMoney(payment.amount),
          description: payment.description,
          interest: split ? formatMoney(split.interestCents / 100) : null,
          principal: split ? formatMoney(split.principalCents / 100) : null,
          balance_after: split ? formatMoney(split.balanceCents / 100) : null,
        };
      }),
    schedule: {
      required: scheduleJson('Required payment', projection.required),
      planned: projection.planned
        ? scheduleJson('Planned payment', projection.planned)
        : null,
    },
  };
}

export async function listDebts(db: UserDb): Promise<ApiResult> {
  const result = await db.sql.query<DebtRow>(
    `select * from public.debts order by archived asc, name asc, id asc`,
  );
  return {
    status: 200,
    body: {
      household_id: db.householdId,
      data: result.rows.map((row) => debtJson(asRecord(row), db.householdId, row)),
    },
  };
}

export async function debtContext(db: UserDb): Promise<ApiResult> {
  const listed = await listDebts(db);
  if (listed.status !== 200) return listed;
  const result = await db.sql.query<DebtRow>(`select * from public.debts`);
  const records = result.rows.map(asRecord);
  const loaded = await loadPayments(db, records.map((record) => record.id));
  const cards = records.map((record) => {
    const payments = loaded.byDebt?.get(record.id) ?? [];
    const projection = projectionFor(record, payments);
    return {
      id: record.id,
      name: record.name,
      lender: record.lender,
      kind: record.kind,
      archived: record.archived,
      balance: formatMoney(projection.currentBalanceCents / 100),
      original_balance: formatMoney(record.originalBalance),
      required_payment: formatMoney(record.requiredPayment),
      planned_payment:
        record.plannedPayment === null ? null : formatMoney(record.plannedPayment),
      progress_percent: projection.progressPercent,
      payoff_date: projection.required.payoffDate,
    };
  });
  cards.sort((a, b) => {
    if (a.archived !== b.archived) {
      if (a.archived) return 1;
      return -1;
    }
    return a.name.localeCompare(b.name);
  });
  return {
    status: 200,
    body: { household_id: db.householdId, debts: cards },
  };
}

export async function getDebt(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound('That debt was not found.');
  const result = await db.sql.query<DebtRow>(
    `select * from public.debts where id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) return notFound('That debt was not found.');
  return { status: 200, body: await debtDetail(db, row) };
}

function isApiResult(value: ApiResult | DebtDraft): value is ApiResult {
  return 'status' in value;
}

function rowFromParsed(value: ReturnType<typeof parseDebtDraft> & { ok: true }) {
  const parsed = value.value;
  return {
    name: parsed.name,
    lender: parsed.lender,
    kind: parsed.kind,
    original_balance: parsed.originalBalance,
    balance: parsed.balance,
    balance_as_of: parsed.balanceAsOf,
    apr: parsed.apr,
    term_months: parsed.termMonths,
    required_payment: parsed.requiredPayment,
    planned_payment: parsed.plannedPayment,
    due_day: parsed.dueDay,
    start_date: parsed.startDate,
    final_payment_date: parsed.finalPaymentDate,
    notes: parsed.notes,
    archived: parsed.archived,
  };
}

export async function createDebt(
  db: UserDb,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  const draft = draftFromBody(body, null);
  if (isApiResult(draft)) return draft;
  const parsed = parseDebtDraft(draft);
  if (!parsed.ok) return validation(parsed.error);
  const row = rowFromParsed(parsed);
  const inserted = await db.sql.query<{ id: string }>(
    `insert into public.debts (
       household_id, name, lender, kind, original_balance, balance, balance_as_of,
       apr, term_months, required_payment, planned_payment, due_day, start_date,
       final_payment_date, notes, archived, updated_at
     ) values (
       public.current_household_id(), $1, $2, $3, $4, $5, $6,
       $7, $8, $9, $10, $11, $12, $13, $14, $15, now()
     )
     returning id`,
    [
      row.name,
      row.lender,
      row.kind,
      row.original_balance,
      row.balance,
      row.balance_as_of,
      row.apr,
      row.term_months,
      row.required_payment,
      row.planned_payment,
      row.due_day,
      row.start_date,
      row.final_payment_date,
      row.notes,
      row.archived,
    ],
  );
  const id = inserted.rows[0]?.id;
  if (!id) return validation('Could not save that debt.');
  const loaded = await getDebt(db, id);
  if (loaded.status === 200) return { status: 201, body: loaded.body };
  return loaded;
}

export async function updateDebt(
  db: UserDb,
  id: string,
  body: Record<string, unknown>,
  callerScopes?: string[],
): Promise<ApiResult> {
  if (!isUuid(id)) return notFound('That debt was not found.');

  const current = await db.sql.query<DebtRow>(
    `select * from public.debts where id = $1`,
    [id],
  );
  const existing = current.rows[0];
  if (!existing) return notFound('That debt was not found.');

  if (Object.keys(body).length === 0) {
    return getDebt(db, id);
  }

  const normalized = normalizeDebtUpdateBody(body);
  if ('status' in normalized) return normalized;

  const debtBody = normalized.debtBody;
  const hasDebtFields = Object.keys(debtBody).length > 0;
  const hasLink = Boolean(normalized.linkLineItemId || normalized.unlinkLineItemId);

  if (!hasDebtFields && !hasLink) {
    return getDebt(db, id);
  }

  const scopeProblem = requireBudgetWriteForDebtLink(callerScopes, hasLink);
  if (scopeProblem) return scopeProblem;

  const linkProblem = await validateDebtLineItemLink(
    db,
    id,
    normalized.linkLineItemId,
    normalized.unlinkLineItemId,
  );
  if (linkProblem) return linkProblem;

  await db.sql.query('savepoint debt_patch');

  if (hasDebtFields) {
    const draft = draftFromBody(debtBody, draftFromRecord(asRecord(existing)));
    if (isApiResult(draft)) {
      await rollbackDebtPatch(db);
      return draft;
    }
    const parsed = parseDebtDraft(draft);
    if (!parsed.ok) {
      await rollbackDebtPatch(db);
      return validation(parsed.error);
    }
    const row = rowFromParsed(parsed);
    const updated = await db.sql.query(
      `update public.debts set
         name = $1,
         lender = $2,
         kind = $3,
         original_balance = $4,
         balance = $5,
         balance_as_of = $6,
         apr = $7,
         term_months = $8,
         required_payment = $9,
         planned_payment = $10,
         due_day = $11,
         start_date = $12,
         final_payment_date = $13,
         notes = $14,
         archived = $15,
         updated_at = now()
       where id = $16
       returning id`,
      [
        row.name,
        row.lender,
        row.kind,
        row.original_balance,
        row.balance,
        row.balance_as_of,
        row.apr,
        row.term_months,
        row.required_payment,
        row.planned_payment,
        row.due_day,
        row.start_date,
        row.final_payment_date,
        row.notes,
        row.archived,
        id,
      ],
    );
    if (!updated.rows[0]) {
      await rollbackDebtPatch(db);
      return notFound('That debt was not found.');
    }
  }

  if (normalized.linkLineItemId) {
    const linked = await updateLineItem(db, normalized.linkLineItemId, { debt_id: id });
    if (linked.status >= 400) {
      await rollbackDebtPatch(db);
      return linked;
    }
  }

  if (normalized.unlinkLineItemId) {
    const unlinked = await updateLineItem(db, normalized.unlinkLineItemId, { debt_id: null });
    if (unlinked.status >= 400) {
      await rollbackDebtPatch(db);
      return unlinked;
    }
  }

  await db.sql.query('release savepoint debt_patch');
  return getDebt(db, id);
}

export async function deleteDebt(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound('That debt was not found.');
  const deleted = await db.sql.query(
    `delete from public.debts where id = $1 returning id`,
    [id],
  );
  if (!deleted.rows[0]) return notFound('That debt was not found.');
  return {
    status: 200,
    body: { household_id: db.householdId, id, deleted: true },
  };
}

export function migrationProblem(): ApiResult {
  return problem(
    503,
    'migration-required',
    'Database update required',
    'Apply the agent API migration before using this route.',
  );
}
