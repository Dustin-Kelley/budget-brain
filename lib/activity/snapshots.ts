import { formatMoney } from '@/lib/api/money';

export function txnSnapshot(row: {
  id: string;
  amount: string | number | null;
  date: string | null;
  description: string | null;
  line_item_id: string | null;
  type: string | null;
  month: number;
  year: number;
  household_id?: string;
  external_id?: string | null;
  updated_at?: string | null;
}) {
  return {
    id: row.id,
    amount: formatMoney(Number(row.amount ?? 0)),
    date: row.date,
    description: row.description,
    line_item_id: row.line_item_id,
    type: row.type,
    month: row.month,
    year: row.year,
    household_id: row.household_id,
    external_id: row.external_id ?? null,
    updated_at: row.updated_at ?? null,
  };
}

export function lineItemSnapshot(row: {
  id: string;
  name: string | null;
  planned_amount: string | number | null;
  category_id: string;
  month: number | null;
  year: number | null;
  due_day?: number | null;
  debt_id?: string | null;
  updated_at?: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    planned_amount: formatMoney(Number(row.planned_amount ?? 0)),
    category_id: row.category_id,
    month: row.month,
    year: row.year,
    due_day: row.due_day ?? null,
    debt_id: row.debt_id ?? null,
    updated_at: row.updated_at ?? null,
  };
}

export function categorySnapshot(row: {
  id: string;
  name: string | null;
  color: string | null;
  sort_order?: number;
  month: number | null;
  year: number | null;
  updated_at?: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    sort_order: row.sort_order ?? 0,
    month: row.month,
    year: row.year,
    updated_at: row.updated_at ?? null,
  };
}

export function incomeSnapshot(row: {
  id: string;
  name: string | null;
  amount: string | number | null;
  month: number | null;
  year: number | null;
  household_id?: string;
  updated_at?: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    amount: formatMoney(Number(row.amount ?? 0)),
    month: row.month,
    year: row.year,
    household_id: row.household_id,
    updated_at: row.updated_at ?? null,
  };
}