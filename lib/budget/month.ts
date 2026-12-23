export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SHORT_MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function budgetMonthSortKey(year: number, monthNumber: number) {
  return year * 12 + (monthNumber - 1);
}

/** Most recent planned month strictly before the target, from category month stamps. */
export function findRecentTemplateMonth(
  rows: { year: number | null; month: number | null }[],
  targetYear: number,
  targetMonth: number,
) {
  const targetKey = budgetMonthSortKey(targetYear, targetMonth);
  let best: { year: number; month: number; key: number } | null = null;
  for (const row of rows) {
    if (typeof row.year !== 'number' || typeof row.month !== 'number') continue;
    const key = budgetMonthSortKey(row.year, row.month);
    if (key >= targetKey) continue;
    if (!best || key > best.key) {
      best = { year: row.year, month: row.month, key };
    }
  }
  if (!best) return null;
  return {
    param: toMonthParam(best.month, best.year),
    label: monthLabel(best.month, best.year),
  };
}

export function shiftMonth(monthNumber: number, year: number, delta: number) {
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return {
    monthNumber: date.getMonth() + 1,
    year: date.getFullYear(),
  };
}

export function toMonthParam(monthNumber: number, year: number) {
  return `${MONTH_NAMES[monthNumber - 1]}-${year}`;
}

/** `February-2026` from the month stepper. Null when the param is not one of those. */
export function parseMonthParam(monthParam: string) {
  const dash = monthParam.indexOf('-');
  if (dash < 1) return null;
  const name = monthParam.slice(0, dash);
  const year = Number(monthParam.slice(dash + 1));
  const index = MONTH_NAMES.findIndex(
    (month) => month.toLowerCase() === name.toLowerCase(),
  );
  if (index < 0 || !Number.isInteger(year)) return null;
  return { monthNumber: index + 1, year };
}

export function monthLabel(monthNumber: number, year: number) {
  return `${MONTH_NAMES[monthNumber - 1]} ${year}`;
}

/** Keep the header month when linking between budget screens. */
export function withMonth(path: string, month: string | undefined) {
  if (!month) return path;
  const [pathname, query] = path.split('?');
  const params = new URLSearchParams(query ?? '');
  params.set('month', month);
  return `${pathname}?${params.toString()}`;
}

/** Calendar day `YYYY-MM-DD` from a date or timestamptz string. */
export function calendarDay(value: string | null | undefined) {
  if (!value) return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  if (!match) return null;
  return match[1];
}

/** True when a transaction date is not inside the budget month it was filed in. */
export function dateFallsOutsideBudgetMonth(
  date: string | null,
  monthParam: string,
) {
  const day = calendarDay(date);
  if (!day) return false;
  const [name, yearStr] = monthParam.split('-');
  const index = MONTH_NAMES.findIndex(
    (month) => month.toLowerCase() === name?.toLowerCase(),
  );
  const year = Number(yearStr);
  if (index < 0 || !Number.isFinite(year)) return false;
  const month = String(index + 1).padStart(2, '0');
  return !day.startsWith(`${year}-${month}`);
}

export function localIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** A date input default that sits inside the budget month being viewed. */
export function defaultTransactionDate(monthParam: string) {
  const now = new Date();
  const current = toMonthParam(now.getMonth() + 1, now.getFullYear());
  if (monthParam === current) return localIsoDate(now);

  const [name, yearStr] = monthParam.split('-');
  const index = MONTH_NAMES.findIndex(
    (month) => month.toLowerCase() === name?.toLowerCase(),
  );
  const year = Number(yearStr);
  if (index === -1 || !Number.isFinite(year)) return localIsoDate(now);
  return localIsoDate(new Date(year, index, 1));
}
