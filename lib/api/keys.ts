import { createHash, randomBytes } from 'node:crypto';
import { normalizeScopes, type ApiScope } from './scopes';

export function hashApiKey(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function hashBody(value: unknown) {
  return createHash('sha256').update(canonicalJson(value)).digest('hex');
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  const parts = keys.map(
    (key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`,
  );
  return `{${parts.join(',')}}`;
}

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuidV4(value: string) {
  return UUID_V4.test(value);
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export type BuiltApiKey = {
  token: string;
  hash: string;
  prefix: string;
  label: string;
  scopes: ApiScope[];
};

export function buildApiKey(
  labelInput: string,
  scopeInput: string[],
): { ok: true; key: BuiltApiKey } | { ok: false; error: string } {
  const label = labelInput.trim();
  if (!label) return { ok: false, error: 'Name the key.' };
  if (label.length > 80) return { ok: false, error: 'Use a name of 80 characters or less.' };

  const scopes = normalizeScopes(scopeInput);
  if (!scopes) {
    return { ok: false, error: 'Choose at least one known scope.' };
  }

  const token = `bb_live_${randomBytes(32).toString('base64url')}`;
  return {
    ok: true,
    key: {
      token,
      hash: hashApiKey(token),
      prefix: token.slice(0, 16),
      label,
      scopes,
    },
  };
}
