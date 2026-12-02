import { parseMonthParam } from '@/lib/budget/month';

/** Days a bill can fall on. The select and the database check use this same range. */
export const DUE_DAY_OPTIONS = Array.from({ length: 31 }, (_, index) => index + 1);

export function dayOrdinal(day: number) {
  const teen = day % 100;
  if (teen >= 11 && teen <= 13) return `${day}th`;
  const last = day % 10;
  if (last === 1) return `${day}st`;
  if (last === 2) return `${day}nd`;
  if (last === 3) return `${day}rd`;
  return `${day}th`;
}

export function lastDayOfMonth(year: number, monthNumber: number) {
  return new Date(year, monthNumber, 0).getDate();
}

/** The day to show and use for this month. Shorter months clamp to the last day. */
export function effectiveDueDay(dueDay: number | null, monthParam: string) {
  if (dueDay === null) return null;
  const parts = parseMonthParam(monthParam);
  if (!parts) return dueDay;
  const last = lastDayOfMonth(parts.year, parts.monthNumber);
  if (dueDay > last) return last;
  return dueDay;
}

export function dueDayLabel(dueDay: number | null, monthParam: string) {
  const day = effectiveDueDay(dueDay, monthParam);
  if (day === null) return null;
  return `Due ${dayOrdinal(day)}`;
}

/** Shown in the editor when this month cannot reach the stored day. */
export function dueDayMonthNote(dueDay: number | null, monthParam: string) {
  if (dueDay === null) return null;
  const parts = parseMonthParam(monthParam);
  if (!parts) return null;
  const last = lastDayOfMonth(parts.year, parts.monthNumber);
  if (dueDay <= last) return null;
  const monthName = monthParam.split('-')[0] || 'This month';
  return `${monthName} uses the ${dayOrdinal(last)}.`;
}

/** Blank clears the due day. A day outside 1–31 is rejected. */
export function dueDayFromInput(value: string): number | null | undefined {
  if (value === '') return null;
  const day = Number(value);
  if (!Number.isInteger(day) || day < 1 || day > 31) return undefined;
  return day;
}

/**
 * null clears the due day. undefined means the caller did not send one.
 * Anything else outside 1–31 is rejected.
 */
export function acceptedDueDay(
  value: number | null | undefined,
): { ok: true; dueDay: number | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, dueDay: undefined };
  if (value === null) return { ok: true, dueDay: null };
  if (!Number.isInteger(value) || value < 1 || value > 31) return { ok: false };
  return { ok: true, dueDay: value };
}

/** A stored day the database accepts, or null when the column is empty or missing. */
export function storedDueDay(value: number | null | undefined) {
  if (typeof value !== 'number') return null;
  if (!Number.isInteger(value) || value < 1 || value > 31) return null;
  return value;
}
