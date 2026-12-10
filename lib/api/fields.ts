import { isUuid } from './keys';

export function unknownField(body: Record<string, unknown>, allowed: string[]) {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) return key;
  }
  return null;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function optionalUuid(
  value: unknown,
): { ok: true; id: string | null } | { ok: false } {
  if (value === null) return { ok: true, id: null };
  if (typeof value !== 'string' || !isUuid(value)) return { ok: false };
  return { ok: true, id: value };
}

export function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isoTimestamp(value: unknown) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function pgConstraint(error: unknown) {
  if (!error || typeof error !== 'object') return null;
  const row = error as { code?: string; constraint?: string };
  if (row.code !== '23505') return null;
  return row.constraint ?? '';
}

export function isMissingMigration(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const row = error as { code?: string; message?: string };
  if (row.code === '42P01' || row.code === '42883' || row.code === '3F000') {
    return true;
  }
  const message = (row.message ?? '').toLowerCase();
  if (message.includes('bb_private') && message.includes('does not exist')) {
    return true;
  }
  if (message.includes('api_keys') && message.includes('does not exist')) {
    return true;
  }
  return false;
}
