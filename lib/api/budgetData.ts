import {
  defaultCategoryColorKey,
  isCategoryColorKey,
  nextCategoryColorKey,
  resolveCategoryColorKey,
} from '@/lib/category-colors';
import { DEFAULT_BUDGET_GROUPS } from '@/lib/budget/defaults';
import { acceptedDueDay } from '@/lib/budget/dueDay';
import {
  budgetTotals,
  groupFigures,
  isZeroBased,
  kindFromType,
  spentByItemId,
} from '@/lib/budget/math';
import {
  monthLabel,
  parseMonthParam,
  shiftMonth,
  toMonthParam,
} from '@/lib/budget/month';
import { cleanDescription, cleanName } from '@/lib/budget/names';
import { budgetProjection, monthPhase, projectionHeadline } from '@/lib/budget/projection';
import type { BudgetGroup, BudgetIncome, BudgetKind, BudgetTransaction } from '@/lib/budget/types';
import type { UserDb } from './db';
import {
  isRealDate,
  isoTimestamp,
  optionalUuid,
  pgConstraint,
  unknownField,
} from './fields';
import { isUuid } from './keys';
import { formatMoney, parseApiMoney } from './money';
import { notFound, problem, validation, type ApiResult } from './problems';

type IncomeRow = {
  id: string;
  name: string | null;
  amount: string | number | null;
};

type CategoryRow = {
  id: string;
  name: string | null;
  color: string | null;
  sort_order: number;
  created_at: string;
};

type ItemRow = {
  id: string;
  name: string | null;
  planned_amount: string | number | null;
  due_day: number | null;
  debt_id: string | null;
  category_id: string;
  created_at: string;
};

type TxnRow = {
  id: string;
  amount: string | number | null;
  date: string | null;
  description: string | null;
  line_item_id: string | null;
  type: string | null;
  created_at: string;
  created_by: string | null;
  external_id: string | null;
  updated_at: string | null;
  month: number;
  year: number;
  line_item_name: string | null;
  group_id: string | null;
  group_name: string | null;
};

const TXN_SELECT = `
  select
    t.id,
    t.amount,
    t.date::text as date,
    t.description,
    t.line_item_id,
    t.type,
    t.created_at,
    t.created_by,
    t.external_id,
    t.updated_at,
    t.month,
    t.year,
    li.name as line_item_name,
    c.id as group_id,
    c.name as group_name
  from public.transactions t
  left join public.line_items li on li.id = t.line_item_id
  left join public.categories c on c.id = li.category_id
`;

export function parseMonthOrProblem(monthParam: string): ApiResult | {
  monthNumber: number;
  year: number;
  param: string;
} {
  const decoded = decodeURIComponent(monthParam);
  const parsed = parseMonthParam(decoded);
  if (!parsed) {
    return problem(
      400,
      'bad-request',
      'Bad month',
      'Use a month like January-2026.',
    );
  }
  return {
    monthNumber: parsed.monthNumber,
    year: parsed.year,
    param: toMonthParam(parsed.monthNumber, parsed.year),
  };
}

function isProblem(value: ApiResult | { monthNumber: number }): value is ApiResult {
  return 'status' in value;
}

function incomeJson(row: IncomeRow, householdId: string, month: string) {
  return {
    id: row.id,
    household_id: householdId,
    name: row.name?.trim() || 'Income',
    amount: formatMoney(row.amount),
    month,
  };
}

function itemJson(row: ItemRow, spent: number) {
  const planned = Number(row.planned_amount ?? 0);
  return {
    id: row.id,
    name: row.name?.trim() || 'Item',
    planned: formatMoney(planned),
    due_day: row.due_day,
    debt_id: row.debt_id,
    spent: formatMoney(spent),
    remaining: formatMoney(planned - spent),
  };
}

export function transactionJson(row: TxnRow, householdId: string) {
  return {
    id: row.id,
    household_id: householdId,
    amount: formatMoney(row.amount),
    kind: row.type === 'income' ? 'income' : 'expense',
    date: row.date,
    description: row.description,
    line_item_id: row.line_item_id,
    line_item_name: row.line_item_name,
    group_id: row.group_id,
    group_name: row.group_name,
    external_id: row.external_id,
    month: toMonthParam(row.month, row.year),
    created_by: row.created_by,
    created_at: isoTimestamp(row.created_at),
    updated_at: isoTimestamp(row.updated_at),
  };
}

async function loadMonthRows(db: UserDb, monthNumber: number, year: number) {
  const [incomeRes, categoryRes, itemRes, txnRes, prevRes, syncRes] =
    await Promise.all([
      db.sql.query<IncomeRow>(
        `select id, name, amount
         from public.income
         where month = $1 and year = $2
         order by created_at asc, id asc`,
        [monthNumber, year],
      ),
      db.sql.query<CategoryRow>(
        `select id, name, color, sort_order, created_at
         from public.categories
         where month = $1 and year = $2
         order by sort_order asc, created_at asc, id asc`,
        [monthNumber, year],
      ),
      db.sql.query<ItemRow>(
        `select li.id, li.name, li.planned_amount, li.due_day, li.debt_id,
                li.category_id, li.created_at
         from public.line_items li
         join public.categories c on c.id = li.category_id
         where c.month = $1 and c.year = $2
         order by li.created_at asc, li.id asc`,
        [monthNumber, year],
      ),
      db.sql.query<TxnRow>(
        `${TXN_SELECT}
         where t.month = $1 and t.year = $2`,
        [monthNumber, year],
      ),
      db.sql.query<{ n: number }>(
        `select count(*)::int as n
         from public.categories
         where month = $1 and year = $2`,
        [
          shiftMonth(monthNumber, year, -1).monthNumber,
          shiftMonth(monthNumber, year, -1).year,
        ],
      ),
      db.sql.query<{ version: string; updated_at: string }>(
        `select version::text as version, updated_at
         from public.household_sync
         where household_id = public.current_household_id()`,
      ),
    ]);

  return {
    income: incomeRes.rows,
    categories: categoryRes.rows,
    items: itemRes.rows,
    transactions: txnRes.rows,
    previousCount: prevRes.rows[0]?.n ?? 0,
    syncVersion: Number(syncRes.rows[0]?.version ?? 0),
  };
}

function toBudgetModels(rows: Awaited<ReturnType<typeof loadMonthRows>>) {
  const income: BudgetIncome[] = rows.income.map((row) => ({
    id: row.id,
    name: row.name?.trim() || 'Income',
    amount: Number(row.amount ?? 0),
  }));
  const itemsByCategory = new Map<string, ItemRow[]>();
  for (const item of rows.items) {
    const list = itemsByCategory.get(item.category_id) ?? [];
    list.push(item);
    itemsByCategory.set(item.category_id, list);
  }
  const groups: BudgetGroup[] = rows.categories.map((row, index) => ({
    id: row.id,
    name: row.name?.trim() || 'Group',
    colorKey: resolveCategoryColorKey(row.color, index),
    items: (itemsByCategory.get(row.id) ?? []).map((item) => ({
      id: item.id,
      name: item.name?.trim() || 'Item',
      planned: Number(item.planned_amount ?? 0),
      dueDay: item.due_day,
      debtId: item.debt_id,
    })),
  }));
  const transactions: BudgetTransaction[] = rows.transactions.map((row) => ({
    id: row.id,
    amount: Number(row.amount ?? 0),
    date: row.date,
    description: row.description?.trim() ?? '',
    lineItemId: row.line_item_id,
    lineItemName: row.line_item_name,
    groupName: row.group_name,
    groupColor: null,
    accountId: null,
    accountName: null,
    kind: kindFromType(row.type),
    createdAt: isoTimestamp(row.created_at) ?? undefined,
    createdBy: row.created_by,
    submitter: null,
  }));
  return { income, groups, transactions };
}

export async function budgetMonthContext(
  db: UserDb,
  monthParam: string,
  includeTransactions: boolean,
): Promise<ApiResult> {
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const rows = await loadMonthRows(db, month.monthNumber, month.year);
  const models = toBudgetModels(rows);
  const totals = budgetTotals(models);
  const figures = groupFigures(models);
  const spent = spentByItemId(models.transactions);
  const previous = shiftMonth(month.monthNumber, month.year, -1);
  const phase = monthPhase(month.param);

  const groups = rows.categories.map((category, index) => {
    const figure = figures[index];
    const items = rows.items.filter((item) => item.category_id === category.id);
    return {
      id: category.id,
      name: category.name?.trim() || 'Group',
      color_key: resolveCategoryColorKey(category.color, index),
      sort_order: category.sort_order,
      items: items.map((item) => itemJson(item, spent.get(item.id) ?? 0)),
      totals: {
        planned: formatMoney(figure?.planned ?? 0),
        spent: formatMoney(figure?.spent ?? 0),
      },
    };
  });

  const body: Record<string, unknown> = {
    household_id: db.householdId,
    month: {
      param: month.param,
      label: monthLabel(month.monthNumber, month.year),
      year: month.year,
      month_number: month.monthNumber,
      previous_month_param: toMonthParam(previous.monthNumber, previous.year),
      can_copy_previous: rows.categories.length === 0 && rows.previousCount > 0,
      phase,
    },
    income: rows.income.map((row) => incomeJson(row, db.householdId, month.param)),
    groups,
    totals: {
      income: formatMoney(totals.income),
      budgeted: formatMoney(totals.budgeted),
      spent: formatMoney(totals.spent),
      left_to_budget: formatMoney(totals.left),
      zero_based: isZeroBased(totals.left),
      unassigned_spent: formatMoney(totals.unassignedSpent),
    },
    transaction_count: rows.transactions.length,
    sync_version: rows.syncVersion,
  };

  if (includeTransactions) {
    const page = pageTransactions(rows.transactions, {
      limit: 50,
      sort: 'newest',
    });
    if (!page.ok) return page.error;
    body.transactions = page.rows.map((row) => transactionJson(row, db.householdId));
    body.next_cursor = page.nextCursor;
    body.has_more = page.hasMore;
  }

  return { status: 200, body };
}

export async function homeContext(db: UserDb, monthParam: string): Promise<ApiResult> {
  const base = await budgetMonthContext(db, monthParam, false);
  if (base.status !== 200 || !base.body || typeof base.body !== 'object') return base;
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const rows = await loadMonthRows(db, month.monthNumber, month.year);
  const models = toBudgetModels(rows);
  const projection = budgetProjection({
    monthParam: month.param,
    ...models,
  });
  const figures = groupFigures(models);
  const totals = budgetTotals(models);
  const spentTotal = totals.spent;
  const slices = figures
    .filter((figure) => figure.spent > 0.004)
    .map((figure) => ({
      group_id: figure.id,
      name: figure.name,
      spent: formatMoney(figure.spent),
      percent_of_spent:
        spentTotal > 0.004
          ? Math.round((figure.spent / spentTotal) * 10000) / 10000
          : 0,
    }));

  let projectionJson: Record<string, unknown> | null = null;
  if (projection) {
    const headline = projectionHeadline(projection);
    projectionJson = {
      phase: projection.phase,
      projected_income: formatMoney(projection.projectedIncome),
      budgeted: formatMoney(projection.budgeted),
      actual_spend: formatMoney(projection.actualSpend),
      projected_spend: formatMoney(projection.projectedSpend),
      projected_surplus: formatMoney(projection.projectedSurplus),
      vs_budgeted: formatMoney(projection.vsBudgeted),
      zeroes_out: projection.zeroesOut,
      over_income: projection.overIncome,
      headline: { title: headline.title, detail: headline.detail },
    };
  }

  return {
    status: 200,
    body: {
      ...(base.body as Record<string, unknown>),
      projection: projectionJson,
      allocation: {
        slices,
        unassigned_spent: formatMoney(totals.unassignedSpent),
      },
    },
  };
}

export async function listIncome(db: UserDb, monthParam: string): Promise<ApiResult> {
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const result = await db.sql.query<IncomeRow>(
    `select id, name, amount
     from public.income
     where month = $1 and year = $2
     order by created_at asc, id asc`,
    [month.monthNumber, month.year],
  );
  return {
    status: 200,
    body: {
      household_id: db.householdId,
      month: month.param,
      data: result.rows.map((row) => incomeJson(row, db.householdId, month.param)),
    },
  };
}

export async function createIncome(
  db: UserDb,
  monthParam: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  const extra = unknownField(body, ['name', 'amount']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  if (typeof body.name !== 'string') return validation('Name the paycheck.', 'name');
  const name = cleanName(body.name);
  if (!name) return validation('Name the paycheck.', 'name');
  const amount = parseApiMoney(body.amount, {
    allowZero: true,
    zeroMessage: 'Amount cannot be negative.',
    positiveMessage: 'Amount cannot be negative.',
  });
  if (!amount.ok) return validation(amount.message, 'amount');

  const inserted = await db.sql.query<IncomeRow>(
    `insert into public.income
       (name, amount, created_by, household_id, month, year)
     values ($1, $2, auth.uid(), public.current_household_id(), $3, $4)
     returning id, name, amount`,
    [name, amount.amount, month.monthNumber, month.year],
  );
  const row = inserted.rows[0];
  if (!row) return validation('Could not add that income line.');
  return { status: 201, body: incomeJson(row, db.householdId, month.param) };
}

export async function updateIncome(
  db: UserDb,
  id: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const extra = unknownField(body, ['name', 'amount']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  if (body.name === undefined && body.amount === undefined) {
    return validation('Send a name or an amount to change.');
  }

  const patch: { name?: string; amount?: number } = {};
  if (body.name !== undefined) {
    if (typeof body.name !== 'string') return validation('Name the paycheck.', 'name');
    const name = cleanName(body.name);
    if (!name) return validation('Name the paycheck.', 'name');
    patch.name = name;
  }
  if (body.amount !== undefined) {
    const amount = parseApiMoney(body.amount, {
      allowZero: true,
      zeroMessage: 'Amount cannot be negative.',
      positiveMessage: 'Amount cannot be negative.',
    });
    if (!amount.ok) return validation(amount.message, 'amount');
    patch.amount = amount.amount;
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.name !== undefined) {
    params.push(patch.name);
    sets.push(`name = $${params.length}`);
  }
  if (patch.amount !== undefined) {
    params.push(patch.amount);
    sets.push(`amount = $${params.length}`);
  }
  params.push(id);
  const updated = await db.sql.query<IncomeRow & { month: number; year: number }>(
    `update public.income
     set ${sets.join(', ')}, updated_at = now()
     where id = $${params.length}
     returning id, name, amount, month, year`,
    params,
  );
  const row = updated.rows[0];
  if (!row) return notFound('That income line was not found.');
  return {
    status: 200,
    body: incomeJson(row, db.householdId, toMonthParam(row.month, row.year)),
  };
}

export async function deleteIncome(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const deleted = await db.sql.query(
    `delete from public.income where id = $1 returning id`,
    [id],
  );
  if (!deleted.rows[0]) return notFound('That income line was not found.');
  return {
    status: 200,
    body: { household_id: db.householdId, id, deleted: true },
  };
}

export async function listCategories(db: UserDb, monthParam: string): Promise<ApiResult> {
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const rows = await loadMonthRows(db, month.monthNumber, month.year);
  const models = toBudgetModels(rows);
  const spent = spentByItemId(models.transactions);
  const data = rows.categories.map((category, index) => ({
    id: category.id,
    household_id: db.householdId,
    name: category.name?.trim() || 'Group',
    color_key: resolveCategoryColorKey(category.color, index),
    sort_order: category.sort_order,
    month: month.param,
    items: rows.items
      .filter((item) => item.category_id === category.id)
      .map((item) => itemJson(item, spent.get(item.id) ?? 0)),
  }));
  return {
    status: 200,
    body: { household_id: db.householdId, month: month.param, data },
  };
}

export async function createCategory(
  db: UserDb,
  monthParam: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  const extra = unknownField(body, ['name']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  if (typeof body.name !== 'string') return validation('Name the group.', 'name');
  const name = cleanName(body.name);
  if (!name) return validation('Name the group.', 'name');

  const existing = await db.sql.query<{ color: string | null }>(
    `select color from public.categories where month = $1 and year = $2`,
    [month.monthNumber, month.year],
  );
  const color = nextCategoryColorKey(existing.rows);
  const inserted = await db.sql.query<CategoryRow>(
    `insert into public.categories (name, household_id, month, year, color)
     values ($1, public.current_household_id(), $2, $3, $4)
     returning id, name, color, sort_order, created_at`,
    [name, month.monthNumber, month.year, color],
  );
  const row = inserted.rows[0];
  if (!row) return validation('Could not add that group.');
  return {
    status: 201,
    body: {
      id: row.id,
      household_id: db.householdId,
      name: row.name,
      color_key: row.color,
      sort_order: row.sort_order,
      month: month.param,
      items: [],
    },
  };
}

export async function updateCategory(
  db: UserDb,
  id: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const extra = unknownField(body, ['name', 'color_key']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  if (body.name === undefined && body.color_key === undefined) {
    return validation('Send a name or a color to change.');
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  if (body.name !== undefined) {
    if (typeof body.name !== 'string') return validation('Name the group.', 'name');
    const name = cleanName(body.name);
    if (!name) return validation('Name the group.', 'name');
    params.push(name);
    sets.push(`name = $${params.length}`);
  }
  if (body.color_key !== undefined) {
    if (typeof body.color_key !== 'string' || !isCategoryColorKey(body.color_key)) {
      return validation('Pick a color from the palette.', 'color_key');
    }
    params.push(body.color_key);
    sets.push(`color = $${params.length}`);
  }
  params.push(id);
  const updated = await db.sql.query<CategoryRow & { month: number; year: number }>(
    `update public.categories
     set ${sets.join(', ')}, updated_at = now()
     where id = $${params.length}
     returning id, name, color, sort_order, created_at, month, year`,
    params,
  );
  const row = updated.rows[0];
  if (!row) return notFound('That group was not found.');
  return {
    status: 200,
    body: {
      id: row.id,
      household_id: db.householdId,
      name: row.name,
      color_key: row.color,
      sort_order: row.sort_order,
      month: toMonthParam(row.month, row.year),
    },
  };
}

export async function deleteCategory(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const deleted = await db.sql.query(
    `delete from public.categories where id = $1 returning id`,
    [id],
  );
  if (!deleted.rows[0]) return notFound('That group was not found.');
  return {
    status: 200,
    body: { household_id: db.householdId, id, deleted: true },
  };
}

export async function reorderCategory(
  db: UserDb,
  id: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const extra = unknownField(body, ['neighbor_id']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  if (typeof body.neighbor_id !== 'string' || !isUuid(body.neighbor_id)) {
    return validation('Choose a group to move.', 'neighbor_id');
  }
  if (body.neighbor_id === id) {
    return { status: 200, body: { household_id: db.householdId, id, moved: false } };
  }

  try {
    await db.sql.query(
      `select public.swap_category_sort_order($1::uuid, $2::uuid)`,
      [id, body.neighbor_id],
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('same month')) {
      return validation('Those groups are not in the same month.');
    }
    return notFound('That group was not found.');
  }
  return { status: 200, body: { household_id: db.householdId, id, moved: true } };
}

async function categoryMonth(db: UserDb, categoryId: string) {
  const result = await db.sql.query<{ month: number; year: number }>(
    `select month, year from public.categories where id = $1`,
    [categoryId],
  );
  return result.rows[0] ?? null;
}

export async function createLineItem(
  db: UserDb,
  categoryId: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  if (!isUuid(categoryId)) return notFound('That group was not found.');
  const extra = unknownField(body, ['name', 'due_day']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  if (typeof body.name !== 'string') return validation('Name the item.', 'name');
  const name = cleanName(body.name);
  if (!name) return validation('Name the item.', 'name');

  let dueDay: number | null = null;
  if (body.due_day !== undefined && body.due_day !== null) {
    if (typeof body.due_day !== 'number') {
      return validation('Pick a day from 1 to 31.', 'due_day');
    }
    const due = acceptedDueDay(body.due_day);
    if (!due.ok || due.dueDay == null) {
      return validation('Pick a day from 1 to 31.', 'due_day');
    }
    dueDay = due.dueDay;
  }

  const category = await categoryMonth(db, categoryId);
  if (!category) return validation('That group is not in this household.');

  const inserted = await db.sql.query<ItemRow>(
    `insert into public.line_items
       (name, category_id, created_by, planned_amount, month, year, due_day)
     values ($1, $2, auth.uid(), 0, $3, $4, $5)
     returning id, name, planned_amount, due_day, debt_id, category_id, created_at`,
    [name, categoryId, category.month, category.year, dueDay],
  );
  const row = inserted.rows[0];
  if (!row) return validation('Could not add that item.');
  return {
    status: 201,
    body: {
      ...itemJson(row, 0),
      household_id: db.householdId,
      category_id: categoryId,
      month: toMonthParam(category.month, category.year),
    },
  };
}

export async function updateLineItem(
  db: UserDb,
  id: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const extra = unknownField(body, ['name', 'planned', 'due_day', 'debt_id']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  if (
    body.name === undefined &&
    body.planned === undefined &&
    body.due_day === undefined &&
    body.debt_id === undefined
  ) {
    return validation('Send a field to change.');
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  if (body.name !== undefined) {
    if (typeof body.name !== 'string') return validation('Name the item.', 'name');
    const name = cleanName(body.name);
    if (!name) return validation('Name the item.', 'name');
    params.push(name);
    sets.push(`name = $${params.length}`);
  }
  if (body.planned !== undefined) {
    const planned = parseApiMoney(body.planned, {
      allowZero: true,
      zeroMessage: 'Planned amount cannot be negative.',
      positiveMessage: 'Planned amount cannot be negative.',
    });
    if (!planned.ok) return validation(planned.message, 'planned');
    params.push(planned.amount);
    sets.push(`planned_amount = $${params.length}`);
  }
  if (body.due_day !== undefined) {
    if (body.due_day !== null && typeof body.due_day !== 'number') {
      return validation('Pick a day from 1 to 31.', 'due_day');
    }
    const due = acceptedDueDay(
      body.due_day === null ? null : (body.due_day as number),
    );
    if (!due.ok || due.dueDay === undefined) {
      return validation('Pick a day from 1 to 31.', 'due_day');
    }
    params.push(due.dueDay);
    sets.push(`due_day = $${params.length}`);
  }
  if (body.debt_id !== undefined) {
    const debt = optionalUuid(body.debt_id);
    if (!debt.ok) return validation('That debt is not in this household.', 'debt_id');
    if (debt.id) {
      const found = await db.sql.query(
        `select id from public.debts where id = $1`,
        [debt.id],
      );
      if (!found.rows[0]) {
        return validation('That debt is not in this household.', 'debt_id');
      }
    }
    params.push(debt.id);
    sets.push(`debt_id = $${params.length}`);
  }

  params.push(id);
  const updated = await db.sql.query<ItemRow & { month: number; year: number }>(
    `update public.line_items
     set ${sets.join(', ')}, updated_at = now()
     where id = $${params.length}
     returning id, name, planned_amount, due_day, debt_id, category_id, created_at, month, year`,
    params,
  );
  const row = updated.rows[0];
  if (!row) return notFound('That item was not found.');
  return {
    status: 200,
    body: {
      ...itemJson(row, 0),
      household_id: db.householdId,
      category_id: row.category_id,
      month: toMonthParam(row.month, row.year),
    },
  };
}

export async function deleteLineItem(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const deleted = await db.sql.query(
    `delete from public.line_items where id = $1 returning id`,
    [id],
  );
  if (!deleted.rows[0]) return notFound('That item was not found.');
  return {
    status: 200,
    body: { household_id: db.householdId, id, deleted: true },
  };
}

type TxnQuery = {
  limit: number;
  cursor: string | null;
  sort: 'newest' | 'oldest' | 'amount';
  kind: 'all' | BudgetKind;
  trackOpen: boolean;
  groupId: string | null;
  itemId: string | null;
  q: string;
};

export function readTxnQuery(url: URL): ApiResult | TxnQuery {
  const limitRaw = url.searchParams.get('limit');
  let limit = 50;
  if (limitRaw !== null) {
    if (!/^\d+$/.test(limitRaw)) return validation('Limit must be a whole number.', 'limit');
    limit = Number(limitRaw);
    if (limit < 1 || limit > 200) {
      return validation('Limit must be from 1 to 200.', 'limit');
    }
  }

  const sortRaw = url.searchParams.get('sort') ?? 'newest';
  if (sortRaw !== 'newest' && sortRaw !== 'oldest' && sortRaw !== 'amount') {
    return validation('Sort must be newest, oldest, or amount.', 'sort');
  }

  const kindRaw = url.searchParams.get('kind') ?? 'all';
  if (kindRaw !== 'all' && kindRaw !== 'income' && kindRaw !== 'expense') {
    return validation('Kind must be all, income, or expense.', 'kind');
  }

  const groupId = url.searchParams.get('group_id');
  if (groupId && !isUuid(groupId)) return validation('Unknown group.', 'group_id');
  const itemId = url.searchParams.get('item_id');
  if (itemId && !isUuid(itemId)) return validation('Unknown item.', 'item_id');

  const q = (url.searchParams.get('q') ?? '').slice(0, 80);
  return {
    limit,
    cursor: url.searchParams.get('cursor'),
    sort: sortRaw,
    kind: kindRaw,
    trackOpen: url.searchParams.get('track') === 'open',
    groupId,
    itemId,
    q,
  };
}

function pageTransactions(rows: TxnRow[], query: Pick<TxnQuery, 'limit' | 'sort'> & { cursor?: string | null }) {
  const sorted = [...rows].sort((a, b) => compareTxns(a, b, query.sort));
  let start = 0;
  if (query.cursor) {
    const id = decodeCursor(query.cursor);
    if (!id) return { ok: false as const, error: validation('That cursor is not valid.', 'cursor') };
    const index = sorted.findIndex((row) => row.id === id);
    if (index < 0) return { ok: false as const, error: validation('That cursor is not valid.', 'cursor') };
    start = index + 1;
  }
  const slice = sorted.slice(start, start + query.limit);
  const hasMore = start + query.limit < sorted.length;
  const last = slice[slice.length - 1];
  return {
    ok: true as const,
    rows: slice,
    hasMore,
    nextCursor: hasMore && last ? encodeCursor(last.id) : null,
  };
}

function compareTxns(a: TxnRow, b: TxnRow, sort: TxnQuery['sort']) {
  if (sort === 'amount') {
    const byAmount = Number(b.amount ?? 0) - Number(a.amount ?? 0);
    if (byAmount !== 0) return byAmount;
  }
  const missing = sort === 'oldest' ? '9999-99-99' : '';
  const dateA = a.date ?? missing;
  const dateB = b.date ?? missing;
  const byDate =
    sort === 'oldest' ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
  if (byDate !== 0) return byDate;
  const createdA = isoTimestamp(a.created_at) ?? '';
  const createdB = isoTimestamp(b.created_at) ?? '';
  const byCreated =
    sort === 'oldest'
      ? createdA.localeCompare(createdB)
      : createdB.localeCompare(createdA);
  if (byCreated !== 0) return byCreated;
  return sort === 'oldest' ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id);
}

function encodeCursor(id: string) {
  return Buffer.from(JSON.stringify({ id }), 'utf8').toString('base64url');
}

function decodeCursor(value: string) {
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as {
      id?: string;
    };
    if (!parsed.id || !isUuid(parsed.id)) return null;
    return parsed.id;
  } catch {
    return null;
  }
}

export async function listTransactions(
  db: UserDb,
  monthParam: string,
  url: URL,
): Promise<ApiResult> {
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const query = readTxnQuery(url);
  if ('status' in query) return query;

  const params: unknown[] = [month.monthNumber, month.year];
  const where = ['t.month = $1', 't.year = $2'];
  if (query.kind === 'income') where.push(`t.type = 'income'`);
  if (query.kind === 'expense') where.push(`t.type is distinct from 'income'`);
  if (query.trackOpen) where.push('t.line_item_id is null');
  if (query.itemId) {
    params.push(query.itemId);
    where.push(`t.line_item_id = $${params.length}`);
  }
  if (query.groupId) {
    params.push(query.groupId);
    where.push(`c.id = $${params.length}`);
  }
  if (query.q.trim()) {
    params.push(`%${query.q.trim().replace(/[\\%_]/g, '\\$&')}%`);
    where.push(`coalesce(t.description, '') ilike $${params.length} escape '\\'`);
  }

  const result = await db.sql.query<TxnRow>(
    `${TXN_SELECT} where ${where.join(' and ')}`,
    params,
  );
  const page = pageTransactions(result.rows, query);
  if (!page.ok) return page.error;
  return {
    status: 200,
    body: {
      household_id: db.householdId,
      month: month.param,
      data: page.rows.map((row) => transactionJson(row, db.householdId)),
      next_cursor: page.nextCursor,
      has_more: page.hasMore,
    },
  };
}

async function lineItemForMonth(db: UserDb, lineItemId: string, month: number, year: number) {
  const result = await db.sql.query<{ month: number | null; year: number | null }>(
    `select c.month, c.year
     from public.line_items li
     join public.categories c on c.id = li.category_id
     where li.id = $1`,
    [lineItemId],
  );
  const row = result.rows[0];
  if (!row) return 'missing' as const;
  if (row.month !== month || row.year !== year) return 'month' as const;
  return 'ok' as const;
}

async function findByExternalId(db: UserDb, externalId: string) {
  const result = await db.sql.query<TxnRow>(
    `${TXN_SELECT} where t.external_id = $1`,
    [externalId],
  );
  return result.rows[0] ?? null;
}

function readExternalId(value: unknown): ApiResult | { id: string | null } {
  if (value === null) return { id: null };
  if (typeof value !== 'string') {
    return validation('external_id must be a string.', 'external_id');
  }
  const text = value.trim();
  if (!text) return { id: null };
  if (text.length > 200) {
    return validation('external_id must be 200 characters or less.', 'external_id');
  }
  return { id: text };
}

export async function createTransaction(
  db: UserDb,
  monthParam: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  const extra = unknownField(body, [
    'amount',
    'kind',
    'date',
    'description',
    'line_item_id',
    'external_id',
  ]);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;

  const amount = parseApiMoney(body.amount, {
    allowZero: false,
    zeroMessage: 'Enter an amount greater than zero.',
    positiveMessage: 'Enter an amount greater than zero.',
  });
  if (!amount.ok) return validation(amount.message, 'amount');

  const kind = body.kind === undefined ? 'expense' : body.kind;
  if (kind !== 'expense' && kind !== 'income') {
    return validation('Choose expense or income.', 'kind');
  }
  if (typeof body.date !== 'string' || !isRealDate(body.date)) {
    return validation('Enter a valid date.', 'date');
  }
  const description =
    body.description === undefined
      ? null
      : typeof body.description === 'string'
        ? cleanDescription(body.description)
        : null;
  if (body.description !== undefined && typeof body.description !== 'string') {
    return validation('Description must be text.', 'description');
  }

  let lineItemId: string | null = null;
  if (body.line_item_id !== undefined && body.line_item_id !== null) {
    const parsed = optionalUuid(body.line_item_id);
    if (!parsed.ok || !parsed.id) {
      return validation('That budget item is not in this household.', 'line_item_id');
    }
    const check = await lineItemForMonth(db, parsed.id, month.monthNumber, month.year);
    if (check === 'missing') {
      return validation('That budget item is not in this household.', 'line_item_id');
    }
    if (check === 'month') {
      return validation('That budget item is not in this month.', 'line_item_id');
    }
    lineItemId = parsed.id;
  }

  let externalId: string | null = null;
  if (body.external_id !== undefined) {
    const parsed = readExternalId(body.external_id);
    if ('status' in parsed) return parsed;
    externalId = parsed.id;
  }
  if (externalId) {
    const existing = await findByExternalId(db, externalId);
    if (existing) {
      return { status: 200, body: transactionJson(existing, db.householdId) };
    }
  }

  try {
    const inserted = await db.sql.query<{ id: string }>(
      `insert into public.transactions (
         amount, description, date, line_item_id, type, year, month,
         household_id, created_by, external_id, updated_at
       ) values (
         $1, $2, $3, $4, $5, $6, $7,
         public.current_household_id(), null, $8, now()
       )
       returning id`,
      [
        amount.amount,
        description,
        body.date,
        lineItemId,
        kind,
        month.year,
        month.monthNumber,
        externalId,
      ],
    );
    const id = inserted.rows[0]?.id;
    if (!id) return validation('Could not add that transaction.');
    const loaded = await db.sql.query<TxnRow>(`${TXN_SELECT} where t.id = $1`, [id]);
    const row = loaded.rows[0];
    if (!row) return validation('Could not add that transaction.');
    return { status: 201, body: transactionJson(row, db.householdId) };
  } catch (error) {
    if (pgConstraint(error) === 'transactions_household_external_id_uidx' && externalId) {
      const existing = await findByExternalId(db, externalId);
      if (existing) return { status: 200, body: transactionJson(existing, db.householdId) };
    }
    throw error;
  }
}

export async function updateTransaction(
  db: UserDb,
  id: string,
  body: Record<string, unknown>,
): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const extra = unknownField(body, [
    'amount',
    'kind',
    'date',
    'description',
    'line_item_id',
    'external_id',
    'month',
  ]);
  if (extra) return validation(`Unknown field ${extra}.`, extra);

  const current = await db.sql.query<TxnRow>(`${TXN_SELECT} where t.id = $1`, [id]);
  const row = current.rows[0];
  if (!row) return notFound('That transaction was not found.');

  let monthNumber = row.month;
  let year = row.year;
  if (body.month !== undefined) {
    if (typeof body.month !== 'string') return validation('Use a month like January-2026.', 'month');
    const month = parseMonthOrProblem(body.month);
    if (isProblem(month)) return month;
    monthNumber = month.monthNumber;
    year = month.year;
  }

  let amount = Number(row.amount ?? 0);
  if (body.amount !== undefined) {
    const parsed = parseApiMoney(body.amount, {
      allowZero: false,
      zeroMessage: 'Enter an amount greater than zero.',
      positiveMessage: 'Enter an amount greater than zero.',
    });
    if (!parsed.ok) return validation(parsed.message, 'amount');
    amount = parsed.amount;
  }

  let kind: BudgetKind = row.type === 'income' ? 'income' : 'expense';
  if (body.kind !== undefined) {
    if (body.kind !== 'expense' && body.kind !== 'income') {
      return validation('Choose expense or income.', 'kind');
    }
    kind = body.kind;
  }

  let date = row.date ?? '';
  if (body.date !== undefined) {
    if (typeof body.date !== 'string' || !isRealDate(body.date)) {
      return validation('Enter a valid date.', 'date');
    }
    date = body.date;
  }

  let description = row.description;
  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return validation('Description must be text.', 'description');
    }
    description = cleanDescription(body.description);
  }

  let lineItemId = row.line_item_id;
  if (body.line_item_id !== undefined) {
    const parsed = optionalUuid(body.line_item_id);
    if (!parsed.ok) {
      return validation('That budget item is not in this household.', 'line_item_id');
    }
    lineItemId = parsed.id;
  }
  if (lineItemId) {
    const check = await lineItemForMonth(db, lineItemId, monthNumber, year);
    if (check === 'missing') {
      return validation('That budget item is not in this household.', 'line_item_id');
    }
    if (check === 'month') {
      return validation('That budget item is not in this month.', 'line_item_id');
    }
  }

  let externalId = row.external_id;
  if (body.external_id !== undefined) {
    const parsed = readExternalId(body.external_id);
    if ('status' in parsed) return parsed;
    externalId = parsed.id;
  }

  try {
    const updated = await db.sql.query(
      `update public.transactions
       set amount = $1,
           description = $2,
           date = $3,
           line_item_id = $4,
           type = $5,
           month = $6,
           year = $7,
           external_id = $8,
           updated_at = now()
       where id = $9
       returning id`,
      [amount, description, date, lineItemId, kind, monthNumber, year, externalId, id],
    );
    if (!updated.rows[0]) return notFound('That transaction was not found.');
  } catch (error) {
    if (pgConstraint(error) === 'transactions_household_external_id_uidx') {
      return problem(
        409,
        'conflict',
        'Duplicate external id',
        'A transaction with that external_id already exists.',
      );
    }
    throw error;
  }

  const loaded = await db.sql.query<TxnRow>(`${TXN_SELECT} where t.id = $1`, [id]);
  const next = loaded.rows[0];
  if (!next) return notFound('That transaction was not found.');
  return { status: 200, body: transactionJson(next, db.householdId) };
}

export async function deleteTransaction(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound();
  const deleted = await db.sql.query(
    `delete from public.transactions where id = $1 returning id`,
    [id],
  );
  if (!deleted.rows[0]) return notFound('That transaction was not found.');
  return {
    status: 200,
    body: { household_id: db.householdId, id, deleted: true },
  };
}

export async function copyPreviousMonth(db: UserDb, monthParam: string): Promise<ApiResult> {
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const previous = shiftMonth(month.monthNumber, month.year, -1);

  const count = await db.sql.query<{ n: number }>(
    `select count(*)::int as n from public.categories where month = $1 and year = $2`,
    [month.monthNumber, month.year],
  );
  if ((count.rows[0]?.n ?? 0) > 0) {
    return {
      status: 409,
      body: {
        type: 'https://www.budgetbrain.io/problems/conflict',
        title: 'Month is not empty',
        status: 409,
        detail: 'This month already has groups. Copy is only for an empty month.',
      },
    };
  }

  const categories = await db.sql.query<
    CategoryRow & { month: number; year: number }
  >(
    `select id, name, color, sort_order, created_at
     from public.categories
     where month = $1 and year = $2
     order by sort_order asc, created_at asc, id asc`,
    [previous.monthNumber, previous.year],
  );
  const items = await db.sql.query<ItemRow>(
    `select li.id, li.name, li.planned_amount, li.due_day, li.debt_id,
            li.category_id, li.created_at
     from public.line_items li
     join public.categories c on c.id = li.category_id
     where c.month = $1 and c.year = $2
     order by li.created_at asc, li.id asc`,
    [previous.monthNumber, previous.year],
  );

  for (const [index, category] of categories.rows.entries()) {
    const inserted = await db.sql.query<{ id: string }>(
      `insert into public.categories
         (name, household_id, month, year, color, sort_order)
       values ($1, public.current_household_id(), $2, $3, $4, $5)
       returning id`,
      [
        category.name,
        month.monthNumber,
        month.year,
        resolveCategoryColorKey(category.color, index),
        category.sort_order,
      ],
    );
    const newId = inserted.rows[0]?.id;
    if (!newId) return validation('Could not copy last month.');
    const groupItems = items.rows.filter((item) => item.category_id === category.id);
    for (const item of groupItems) {
      await db.sql.query(
        `insert into public.line_items
           (name, category_id, created_by, planned_amount, month, year, debt_id, due_day)
         values ($1, $2, auth.uid(), $3, $4, $5, $6, $7)`,
        [
          item.name,
          newId,
          item.planned_amount,
          month.monthNumber,
          month.year,
          item.debt_id,
          item.due_day,
        ],
      );
    }
  }

  await db.sql.query(
    `delete from public.income where month = $1 and year = $2`,
    [month.monthNumber, month.year],
  );
  const income = await db.sql.query<IncomeRow & { created_by: string }>(
    `select id, name, amount, created_by
     from public.income
     where month = $1 and year = $2
     order by created_at asc, id asc`,
    [previous.monthNumber, previous.year],
  );
  for (const line of income.rows) {
    await db.sql.query(
      `insert into public.income
         (name, amount, created_by, household_id, month, year)
       values ($1, $2, $3, public.current_household_id(), $4, $5)`,
      [line.name, line.amount, line.created_by, month.monthNumber, month.year],
    );
  }

  return {
    status: 200,
    body: {
      household_id: db.householdId,
      month: month.param,
      copied: true,
      groups: categories.rows.length,
    },
  };
}

export async function ensureDefaults(db: UserDb, monthParam: string): Promise<ApiResult> {
  const month = parseMonthOrProblem(monthParam);
  if (isProblem(month)) return month;
  const existing = await db.sql.query(
    `select id from public.categories limit 1`,
  );
  if (existing.rows[0]) {
    return {
      status: 200,
      body: { household_id: db.householdId, month: month.param, seeded: false },
    };
  }

  const started = Date.now();
  for (let index = 0; index < DEFAULT_BUDGET_GROUPS.length; index += 1) {
    const group = DEFAULT_BUDGET_GROUPS[index];
    const inserted = await db.sql.query<{ id: string }>(
      `insert into public.categories
         (name, household_id, month, year, color, created_at)
       values ($1, public.current_household_id(), $2, $3, $4, $5)
       returning id`,
      [
        group.name,
        month.monthNumber,
        month.year,
        defaultCategoryColorKey(index),
        new Date(started + index * 1000).toISOString(),
      ],
    );
    const categoryId = inserted.rows[0]?.id;
    if (!categoryId) return validation('Could not add a starter group.');
    for (let itemIndex = 0; itemIndex < group.items.length; itemIndex += 1) {
      await db.sql.query(
        `insert into public.line_items
           (name, category_id, created_by, planned_amount, month, year, created_at)
         values ($1, $2, auth.uid(), 0, $3, $4, $5)`,
        [
          group.items[itemIndex],
          categoryId,
          month.monthNumber,
          month.year,
          new Date(started + index * 1000 + itemIndex + 1).toISOString(),
        ],
      );
    }
  }

  return {
    status: 200,
    body: { household_id: db.householdId, month: month.param, seeded: true },
  };
}

export async function householdSync(db: UserDb): Promise<ApiResult> {
  const result = await db.sql.query<{ version: string; updated_at: string }>(
    `select version::text as version, updated_at
     from public.household_sync
     where household_id = public.current_household_id()`,
  );
  const row = result.rows[0];
  return {
    status: 200,
    body: {
      household_id: db.householdId,
      version: Number(row?.version ?? 0),
      updated_at: isoTimestamp(row?.updated_at),
    },
  };
}
