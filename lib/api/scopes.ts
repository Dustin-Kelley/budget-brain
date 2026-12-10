export const API_SCOPES = [
  'profile:read',
  'profile:write',
  'budget:read',
  'budget:write',
  'budget:danger',
  'debts:read',
  'debts:write',
  'household:admin',
] as const;

export type ApiScope = (typeof API_SCOPES)[number];

export const DEFAULT_API_SCOPES: ApiScope[] = [
  'budget:read',
  'budget:write',
  'debts:read',
  'debts:write',
];

export const SCOPE_DETAILS: {
  id: ApiScope;
  label: string;
  detail: string;
}[] = [
  {
    id: 'budget:read',
    label: 'Read the budget',
    detail: 'Months, income, groups, items, and transactions.',
  },
  {
    id: 'budget:write',
    label: 'Change the budget',
    detail: 'Add and edit income, groups, items, and transactions.',
  },
  {
    id: 'debts:read',
    label: 'Read debts',
    detail: 'Debt list, balances, and payoff schedules.',
  },
  {
    id: 'debts:write',
    label: 'Change debts',
    detail: 'Add, edit, and delete debts.',
  },
  {
    id: 'profile:read',
    label: 'Read profile',
    detail: 'Your name, email, household, and key list.',
  },
  {
    id: 'profile:write',
    label: 'Manage keys',
    detail: 'Create and revoke more API keys.',
  },
  {
    id: 'budget:danger',
    label: 'Dangerous month changes',
    detail: 'Saved on the key. Reset and rollover are not in this API version yet.',
  },
  {
    id: 'household:admin',
    label: 'Household admin',
    detail: 'Saved on the key. Invites are not in this API version yet.',
  },
];

const SCOPE_SET = new Set<string>(API_SCOPES);

export function isApiScope(value: string): value is ApiScope {
  return SCOPE_SET.has(value);
}

/** Unique scopes in a stable order. Null when the list is empty or unknown. */
export function normalizeScopes(values: string[]): ApiScope[] | null {
  const picked: ApiScope[] = [];
  for (const scope of API_SCOPES) {
    if (values.includes(scope)) picked.push(scope);
  }
  if (picked.length !== new Set(values).size) return null;
  if (picked.length === 0) return null;
  return picked;
}
