import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ApiCaller } from '@/lib/api/authenticate';
import {
  budgetMonthContext,
  copyPreviousMonth,
  createCategory,
  createIncome,
  createLineItem,
  createTransaction,
  deleteCategory,
  deleteIncome,
  deleteLineItem,
  deleteTransaction,
  ensureDefaults,
  homeContext,
  listTransactions,
  updateCategory,
  updateIncome,
  updateLineItem,
  updateTransaction,
} from '@/lib/api/budgetData';
import { listActivity, undoActivity } from '@/lib/api/activityData';
import { getMe } from '@/lib/api/identityData';
import { listDebts, updateDebt } from '@/lib/api/debtData';
import { debtUpdateAllowedInputKeys } from '@/lib/api/debtPatch';
import { callerHasScope } from '@/lib/api/authenticate';
import { jsonToolContent, mapApiResult, runCreate, toolError, withApiCaller } from './execute';
import { registerBudgetTool } from './registerTool';
import { money } from '@/lib/budget/math';

const monthField = z.string().describe('Budget month, e.g. January-2026');

class MoveMoneyError extends Error {}

export function registerBudgetBrainTools(server: McpServer, getCaller: () => ApiCaller | null) {
  registerBudgetTool(
    server,
    'get_budget_overview',
    {
      title: 'Get budget overview',
      description:
        'Load a zero-based envelope snapshot for one budget month (income, groups, line items, totals, left to budget). Always call this before planning or logging spend for that month.',
      inputSchema: {
        month: monthField,
        include_transactions: z
          .boolean()
          .optional()
          .describe('Include all transactions in the month (heavier payload).'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ month, include_transactions }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:read', (db) =>
        budgetMonthContext(db, month, Boolean(include_transactions)),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'get_home_summary',
    {
      title: 'Home summary',
      description:
        'Month projection and pacing (past/current/future in America/Chicago). Use for check-ins, not for editing.',
      inputSchema: { month: monthField },
      annotations: { readOnlyHint: true },
    },
    async ({ month }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:read', (db) => homeContext(db, month));
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'log_expense',
    {
      title: 'Log an expense',
      description:
        'Add spending to a budget month. Prefer an existing line item id from get_budget_overview. Use external_id to dedupe imports. Tell the user what you logged.',
      inputSchema: {
        month: monthField,
        amount: z.string().describe('Two decimal places, e.g. 42.50'),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        description: z.string().max(500).optional(),
        line_item_id: z.string().uuid().optional(),
        external_id: z.string().max(200).optional(),
      },
      annotations: { destructiveHint: false },
      writeParity: {
        pathParams: ['month'],
        apiHandlerFields: ['amount', 'date', 'kind', 'description', 'line_item_id', 'external_id'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const body = {
        amount: input.amount,
        date: input.date,
        kind: 'expense',
        description: input.description ?? '',
        line_item_id: input.line_item_id,
        external_id: input.external_id,
      };
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        runCreate(db, `MCP log_expense ${input.month}`, body, () =>
          createTransaction(db, input.month, body),
        ),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'log_income',
    {
      title: 'Log income',
      description: 'Record income activity in a budget month (same as an income-kind transaction).',
      inputSchema: {
        month: monthField,
        amount: z.string(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        description: z.string().max(500).optional(),
        line_item_id: z.string().uuid().optional(),
        external_id: z.string().max(200).optional(),
      },
      writeParity: {
        pathParams: ['month'],
        apiHandlerFields: ['amount', 'date', 'kind', 'description', 'line_item_id', 'external_id'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const body = {
        amount: input.amount,
        date: input.date,
        kind: 'income',
        description: input.description ?? '',
        line_item_id: input.line_item_id,
        external_id: input.external_id,
      };
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        runCreate(db, `MCP log_income ${input.month}`, body, () =>
          createTransaction(db, input.month, body),
        ),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'find_transactions',
    {
      title: 'Find transactions',
      description: 'List transactions filed in a budget month. Use before logging duplicates.',
      inputSchema: { month: monthField },
      annotations: { readOnlyHint: true },
    },
    async ({ month }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:read', (db) =>
        listTransactions(db, month, new URL('http://local/transactions')),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'set_category_budget',
    {
      title: 'Set envelope planned amount',
      description:
        'Allocate planned dollars to a line item (envelope). Ask before large changes to past months.',
      inputSchema: {
        line_item_id: z.string().uuid(),
        planned: z.string().describe('Planned amount with two decimals'),
      },
      writeParity: {
        pathParams: ['line_item_id'],
        apiHandlerFields: ['planned'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const body = { planned: input.planned };
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        updateLineItem(db, input.line_item_id, body),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'move_money_between_categories',
    {
      title: 'Move money between envelopes',
      description:
        'Adjust planned amounts on two line items by opposite deltas (zero-sum move). Confirm with the user first.',
      inputSchema: {
        from_line_item_id: z.string().uuid(),
        to_line_item_id: z.string().uuid(),
        amount: z.string().describe('Positive amount to move'),
      },
      writeParity: {
        mcpOnlyFields: ['from_line_item_id', 'to_line_item_id', 'amount'],
        apiHandlerFields: ['planned'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const amt = money(input.amount);
      if (!Number.isFinite(amt) || amt <= 0) return toolError('amount must be a positive money string');
      const fromPlanned = (current: string) => money(money(current) - amt).toFixed(2);
      const toPlanned = (current: string) => money(money(current) + amt).toFixed(2);

      let result;
      try {
        result = await withApiCaller(caller, 'budget:write', async (db) => {
          const fromCtx = await db.sql.query<{ planned_amount: string }>(
            `select planned_amount::text from public.line_items where id = $1`,
            [input.from_line_item_id],
          );
          const toCtx = await db.sql.query<{ planned_amount: string }>(
            `select planned_amount::text from public.line_items where id = $1`,
            [input.to_line_item_id],
          );
          const fromRow = fromCtx.rows[0];
          const toRow = toCtx.rows[0];
          if (!fromRow || !toRow) {
            return { status: 404, body: { title: 'Not found', detail: 'Line item not found.' } };
          }
          const first = await updateLineItem(db, input.from_line_item_id, {
            planned: fromPlanned(fromRow.planned_amount),
          });
          if (first.status >= 400) {
            const body = first.body as { detail?: string };
            throw new MoveMoneyError(body.detail ?? 'Could not update the first envelope.');
          }
          const second = await updateLineItem(db, input.to_line_item_id, {
            planned: toPlanned(toRow.planned_amount),
          });
          if (second.status >= 400) {
            const body = second.body as { detail?: string };
            throw new MoveMoneyError(body.detail ?? 'Could not update the second envelope.');
          }
          return second;
        });
      } catch (error) {
        if (error instanceof MoveMoneyError) return toolError(error.message);
        console.error(error);
        return toolError('Could not move money.');
      }
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'create_category',
    {
      title: 'Create a group',
      description: 'Add a new category group in a budget month, optionally with a first envelope.',
      inputSchema: {
        month: monthField,
        name: z.string().max(80),
        first_line_item_name: z.string().max(80).optional(),
      },
      writeParity: {
        pathParams: ['month'],
        mcpOnlyFields: ['first_line_item_name'],
        apiHandlerFields: ['name'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', async (db) => {
        const cat = await runCreate(db, `MCP create_category ${input.month}`, { name: input.name }, () =>
          createCategory(db, input.month, { name: input.name }),
        );
        if (cat.status >= 400) return cat;
        if (!input.first_line_item_name) return cat;
        const catBody = cat.body as { id?: string };
        if (!catBody.id) return cat;
        return runCreate(
          db,
          `MCP create_category item ${catBody.id}`,
          { name: input.first_line_item_name },
          () =>
            createLineItem(db, catBody.id!, { name: input.first_line_item_name }),
        );
      });
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'prepare_month',
    {
      title: 'Prepare a budget month',
      description:
        'Copy the previous plan or seed default groups for an empty month, then return the overview.',
      inputSchema: {
        month: monthField,
        strategy: z.enum(['copy_previous', 'ensure_defaults']).optional(),
      },
      writeParity: {
        pathParams: ['month'],
        mcpOnlyFields: ['strategy'],
        apiHandlerFields: [],
      },
    },
    async ({ month, strategy }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', async (db) => {
        if (strategy === 'ensure_defaults') {
          const seeded = await ensureDefaults(db, month);
          if (seeded.status >= 400) return seeded;
        } else {
          const copied = await copyPreviousMonth(db, month);
          if (copied.status >= 400 && copied.status !== 409) return copied;
        }
        return budgetMonthContext(db, month, false);
      });
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'review_unassigned_transactions',
    {
      title: 'Review unassigned transactions',
      description: 'List expenses in a month with no line item — good for cleanup after imports.',
      inputSchema: { month: monthField },
      annotations: { readOnlyHint: true },
    },
    async ({ month }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:read', async (db) => {
        const listed = await listTransactions(db, month, new URL('http://local/transactions'));
        if (listed.status >= 400) return listed;
        const body = listed.body as { data?: { line_item_id?: string | null; kind?: string }[] };
        const unassigned = (body.data ?? []).filter(
          (row) => row.kind === 'expense' && !row.line_item_id,
        );
        return { status: 200, body: { month, count: unassigned.length, transactions: unassigned } };
      });
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'get_spending_by_category',
    {
      title: 'Spending by group',
      description: 'Summarize spent vs planned per category group for a month.',
      inputSchema: { month: monthField },
      annotations: { readOnlyHint: true },
    },
    async ({ month }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:read', async (db) => {
        const ctx = await budgetMonthContext(db, month, false);
        if (ctx.status >= 400) return ctx;
        const body = ctx.body as {
          groups?: {
            name: string;
            planned_total?: string;
            spent_total?: string;
          }[];
        };
        return { status: 200, body: { month, groups: body.groups ?? [] } };
      });
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'list_recent_activity',
    {
      title: 'List recent activity',
      description: 'Household activity feed (agent writes with undo). Use after making changes.',
      inputSchema: {
        limit: z.number().int().min(1).max(100).optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ limit }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const url = new URL('http://local/activity');
      if (limit) url.searchParams.set('limit', String(limit));
      const result = await withApiCaller(caller, 'budget:read', (db) => listActivity(db, url));
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'undo_activity',
    {
      title: 'Undo an agent change',
      description: 'Revert one reversible agent activity row. Confirm with the user first.',
      inputSchema: { activity_id: z.string().uuid() },
      annotations: { destructiveHint: true },
      writeParity: {
        pathParams: ['activity_id'],
        apiHandlerFields: [],
      },
    },
    async ({ activity_id }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', (db) => undoActivity(db, activity_id));
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'list_debts',
    {
      title: 'List debts',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'debts:read', (db) => listDebts(db));
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'update_debt',
    {
      title: 'Update a debt',
      description:
        'Patch debt terms for the household. Use apr (0–100) or the alias interest_rate; use required_payment or the alias minimum_payment — never both names for the same field. Optional link_line_item_id / unlink_line_item_id change line_items.debt_id and need budget:write on the connection in addition to debts:write. Confirm before changing terms the user did not ask for.',
      inputSchema: {
        debt_id: z.string().uuid(),
        name: z.string().max(120).optional(),
        balance: z.string().optional(),
        apr: z.string().optional().describe('Annual rate 0–100. Alias: interest_rate'),
        interest_rate: z.string().optional().describe('Alias for apr'),
        required_payment: z.string().optional().describe('Minimum payment. Alias: minimum_payment'),
        minimum_payment: z.string().optional().describe('Alias for required_payment'),
        planned_payment: z.string().optional(),
        term_months: z.union([z.number().int(), z.string()]).optional(),
        due_day: z.union([z.number().int(), z.string(), z.null()]).optional(),
        start_date: z.string().optional(),
        link_line_item_id: z
          .string()
          .uuid()
          .optional()
          .describe('Link this debt to a budget line item (sets line_items.debt_id).'),
        unlink_line_item_id: z
          .string()
          .uuid()
          .optional()
          .describe('Remove the debt link from this line item when it points at this debt.'),
      },
      annotations: { destructiveHint: true },
      writeParity: {
        pathParams: ['debt_id'],
        apiHandlerFields: debtUpdateAllowedInputKeys(),
        aliases: { interest_rate: 'apr', minimum_payment: 'required_payment' },
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const { debt_id, ...body } = input;
      const hasLink = 'link_line_item_id' in body || 'unlink_line_item_id' in body;
      if (hasLink && !callerHasScope(caller, 'budget:write')) {
        return toolError(
          'Linking a debt to a budget line item needs budget:write on this connection.',
        );
      }
      const result = await withApiCaller(caller, 'debts:write', (db) =>
        updateDebt(db, debt_id, body, caller.scopes),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'update_transaction',
    {
      title: 'Update a transaction',
      description:
        'Change amount, calendar date, description, kind (expense|income), filed month, or line item assignment. Unknown fields are rejected. Logs activity for undo when written via an agent key.',
      inputSchema: {
        transaction_id: z.string().uuid(),
        amount: z.string().optional(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        description: z.string().max(500).optional(),
        line_item_id: z.string().uuid().nullable().optional(),
        month: monthField.optional(),
        kind: z.enum(['expense', 'income']).optional(),
      },
      writeParity: {
        pathParams: ['transaction_id'],
        apiHandlerFields: [
          'amount',
          'date',
          'description',
          'line_item_id',
          'month',
          'kind',
          'external_id',
        ],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const { transaction_id, ...body } = input;
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        updateTransaction(db, transaction_id, body),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'delete_transaction',
    {
      title: 'Delete a transaction',
      description:
        'Permanently remove one budget transaction in your household. Confirm with the user first. Logs activity for undo.',
      inputSchema: { transaction_id: z.string().uuid() },
      annotations: { destructiveHint: true },
      writeParity: {
        pathParams: ['transaction_id'],
        apiHandlerFields: [],
      },
    },
    async ({ transaction_id }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        deleteTransaction(db, transaction_id),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'rename_line_item',
    {
      title: 'Rename a line item',
      description: 'Change the display name of one envelope (line item) in the plan.',
      inputSchema: {
        line_item_id: z.string().uuid(),
        name: z.string().max(80),
      },
      writeParity: {
        pathParams: ['line_item_id'],
        apiHandlerFields: ['name'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        updateLineItem(db, input.line_item_id, { name: input.name }),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'delete_line_item',
    {
      title: 'Delete a line item',
      description:
        'Remove an envelope from its group. Transactions that pointed at it keep their amounts but lose the assignment (line_item_id becomes null). Confirm first.',
      inputSchema: { line_item_id: z.string().uuid() },
      annotations: { destructiveHint: true },
      writeParity: {
        pathParams: ['line_item_id'],
        apiHandlerFields: [],
      },
    },
    async ({ line_item_id }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        deleteLineItem(db, line_item_id),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'rename_group',
    {
      title: 'Rename or recolor a group',
      description:
        'Rename a category group for a month, or change its palette color_key. Send name and/or color_key.',
      inputSchema: {
        group_id: z.string().uuid(),
        name: z.string().max(80).optional(),
        color_key: z.string().optional(),
      },
      writeParity: {
        pathParams: ['group_id'],
        apiHandlerFields: ['name', 'color_key'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const { group_id, ...body } = input;
      if (body.name === undefined && body.color_key === undefined) {
        return toolError('Send a name or color_key to change.');
      }
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        updateCategory(db, group_id, body),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'delete_group',
    {
      title: 'Delete a group',
      description:
        'Delete a category group and every line item inside it (cascade). Transactions on those items are unassigned, not deleted. Confirm first.',
      inputSchema: { group_id: z.string().uuid() },
      annotations: { destructiveHint: true },
      writeParity: {
        pathParams: ['group_id'],
        apiHandlerFields: [],
      },
    },
    async ({ group_id }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        deleteCategory(db, group_id),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'update_income',
    {
      title: 'Update income',
      description: 'Change the name and/or amount on an existing income row for its month.',
      inputSchema: {
        income_id: z.string().uuid(),
        name: z.string().max(80).optional(),
        amount: z.string().optional(),
      },
      writeParity: {
        pathParams: ['income_id'],
        apiHandlerFields: ['name', 'amount'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const { income_id, ...body } = input;
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        updateIncome(db, income_id, body),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'delete_income',
    {
      title: 'Delete income',
      description: 'Remove one income line from its budget month. Confirm first.',
      inputSchema: { income_id: z.string().uuid() },
      annotations: { destructiveHint: true },
      writeParity: {
        pathParams: ['income_id'],
        apiHandlerFields: [],
      },
    },
    async ({ income_id }) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        deleteIncome(db, income_id),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'set_income',
    {
      title: 'Add income',
      description: 'Create a new income line for a month. Use update_income to edit an existing row.',
      inputSchema: {
        month: monthField,
        name: z.string().max(80),
        amount: z.string(),
      },
      writeParity: {
        pathParams: ['month'],
        apiHandlerFields: ['name', 'amount'],
      },
    },
    async (input) => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const body = { name: input.name, amount: input.amount };
      const result = await withApiCaller(caller, 'budget:write', (db) =>
        runCreate(db, `MCP set_income ${input.month}`, body, () => createIncome(db, input.month, body)),
      );
      if ('error' in result) return toolError(result.error);
      return mapApiResult(result);
    },
  );

  registerBudgetTool(
    server,
    'whoami',
    {
      title: 'Who am I',
      description: 'Household and scopes for this connection (debug).',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      const caller = getCaller();
      if (!caller) return toolError('Not authenticated');
      const result = await withApiCaller(caller, 'profile:read', (db) => getMe(db));
      if ('error' in result) return toolError(result.error);
      const me = await mapApiResult(result);
      return jsonToolContent({
        ...(JSON.parse(me.content[0].text) as object),
        connection: {
          api_key_label: caller.apiKeyLabel,
          scopes: caller.scopes,
        },
      });
    },
  );
}