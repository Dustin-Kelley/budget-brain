/**
 * Write-tool input keys advertised to agents vs API handler allowlists (after MCP mapping).
 * Used by schema parity tests — keep in sync with registerTools.ts handlers.
 */

import { debtUpdateAllowedInputKeys } from '@/lib/api/debtPatch';

export type WriteToolSpec = {
  /** MCP tool input keys from the Zod schema (excluding path-like ids that map outside the body). */
  mcpInputKeys: string[];
  /** Keys passed to the REST data handler (after aliases / MCP-only fields removed). */
  apiBodyKeys: string[];
  mcpOnlyKeys?: string[];
  aliases?: Record<string, string>;
};

export const MCP_WRITE_TOOL_SPECS: Record<string, WriteToolSpec> = {
  log_expense: {
    mcpInputKeys: ['month', 'amount', 'date', 'description', 'line_item_id', 'external_id'],
    apiBodyKeys: ['amount', 'date', 'kind', 'description', 'line_item_id', 'external_id'],
    mcpOnlyKeys: ['month'],
  },
  log_income: {
    mcpInputKeys: ['month', 'amount', 'date', 'description', 'line_item_id', 'external_id'],
    apiBodyKeys: ['amount', 'date', 'kind', 'description', 'line_item_id', 'external_id'],
    mcpOnlyKeys: ['month'],
  },
  set_category_budget: {
    mcpInputKeys: ['line_item_id', 'planned'],
    apiBodyKeys: ['planned'],
    mcpOnlyKeys: ['line_item_id'],
  },
  move_money_between_categories: {
    mcpInputKeys: ['from_line_item_id', 'to_line_item_id', 'amount'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['from_line_item_id', 'to_line_item_id', 'amount'],
  },
  create_category: {
    mcpInputKeys: ['month', 'name', 'first_line_item_name'],
    apiBodyKeys: ['name'],
    mcpOnlyKeys: ['month', 'first_line_item_name'],
  },
  prepare_month: {
    mcpInputKeys: ['month', 'strategy'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['month', 'strategy'],
  },
  undo_activity: {
    mcpInputKeys: ['activity_id'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['activity_id'],
  },
  update_debt: {
    mcpInputKeys: [
      'debt_id',
      ...debtUpdateAllowedInputKeys(),
    ],
    apiBodyKeys: [...debtUpdateAllowedInputKeys()],
    mcpOnlyKeys: ['debt_id'],
    aliases: { interest_rate: 'apr', minimum_payment: 'required_payment' },
  },
  set_income: {
    mcpInputKeys: ['month', 'name', 'amount'],
    apiBodyKeys: ['name', 'amount'],
    mcpOnlyKeys: ['month'],
  },
  update_transaction: {
    mcpInputKeys: [
      'transaction_id',
      'amount',
      'date',
      'description',
      'line_item_id',
      'month',
      'kind',
    ],
    apiBodyKeys: ['amount', 'date', 'description', 'line_item_id', 'month', 'kind'],
    mcpOnlyKeys: ['transaction_id'],
  },
  delete_transaction: {
    mcpInputKeys: ['transaction_id'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['transaction_id'],
  },
  rename_line_item: {
    mcpInputKeys: ['line_item_id', 'name'],
    apiBodyKeys: ['name'],
    mcpOnlyKeys: ['line_item_id'],
  },
  delete_line_item: {
    mcpInputKeys: ['line_item_id'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['line_item_id'],
  },
  rename_group: {
    mcpInputKeys: ['group_id', 'name', 'color_key'],
    apiBodyKeys: ['name', 'color_key'],
    mcpOnlyKeys: ['group_id'],
  },
  delete_group: {
    mcpInputKeys: ['group_id'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['group_id'],
  },
  update_income: {
    mcpInputKeys: ['income_id', 'name', 'amount'],
    apiBodyKeys: ['name', 'amount'],
    mcpOnlyKeys: ['income_id'],
  },
  delete_income: {
    mcpInputKeys: ['income_id'],
    apiBodyKeys: [],
    mcpOnlyKeys: ['income_id'],
  },
};