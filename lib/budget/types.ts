export type BudgetKind = 'expense' | 'income';

export type BudgetView = 'planned' | 'spent' | 'remaining';

export type BudgetIncome = {
  id: string;
  name: string;
  amount: number;
};

export type BudgetItem = {
  id: string;
  name: string;
  planned: number;
  /** Day of the month, 1–31. Null when the item has no due date. */
  dueDay: number | null;
  /** Debt this item pays, or null when it is not linked. */
  debtId: string | null;
};

export type BudgetGroup = {
  id: string;
  name: string;
  /** Palette key. Null until the user picks one, or before the column exists. */
  colorKey: string | null;
  items: BudgetItem[];
};

export type BudgetAccount = {
  id: string;
  name: string;
  institution: string | null;
};

export type BudgetSubmitter = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  avatarUrl: string | null;
};

export type BudgetTransaction = {
  id: string;
  amount: number;
  date: string | null;
  description: string;
  lineItemId: string | null;
  lineItemName: string | null;
  groupName: string | null;
  /** Resolved CSS color for the group dot. Null when the row has no group. */
  groupColor: string | null;
  accountId: string | null;
  accountName: string | null;
  kind: BudgetKind;
  /** When the row was created. Keeps order stable inside a single day. */
  createdAt?: string;
  /** Set for expenses a person entered. Null for imports and legacy rows. */
  createdBy: string | null;
  submitter: BudgetSubmitter | null;
};

export type BudgetMonth = {
  monthParam: string;
  monthLabel: string;
  previousMonthParam: string;
  previousMonthLabel: string;
  canCopyPrevious: boolean;
  income: BudgetIncome[];
  groups: BudgetGroup[];
  transactions: BudgetTransaction[];
  accounts: BudgetAccount[];
  accountsLinked: boolean;
  loadError: string | null;
};

export type TransactionDraft = {
  id?: string;
  amount: string;
  description: string;
  date: string;
  lineItemId: string;
  accountId: string;
  kind: BudgetKind;
};
