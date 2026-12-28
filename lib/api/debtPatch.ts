import { isUuid } from './keys';
import { unknownField } from './fields';
import { validation, type ApiResult } from './problems';

/** Canonical debt PATCH fields (public API and MCP after normalization). */
export const DEBT_UPDATE_FIELDS = [
  'name',
  'lender',
  'kind',
  'original_balance',
  'balance',
  'balance_as_of',
  'apr',
  'term_months',
  'required_payment',
  'planned_payment',
  'due_day',
  'start_date',
  'final_payment_date',
  'notes',
  'archived',
] as const;

export const DEBT_UPDATE_ALIASES: Record<string, (typeof DEBT_UPDATE_FIELDS)[number]> = {
  interest_rate: 'apr',
  minimum_payment: 'required_payment',
};

export const DEBT_LINK_FIELDS = ['link_line_item_id', 'unlink_line_item_id'] as const;

export type NormalizedDebtUpdate = {
  debtBody: Record<string, unknown>;
  linkLineItemId: string | null;
  unlinkLineItemId: string | null;
};

export function debtUpdateAllowedInputKeys() {
  return [
    ...DEBT_UPDATE_FIELDS,
    ...DEBT_LINK_FIELDS,
    ...Object.keys(DEBT_UPDATE_ALIASES),
  ];
}

export function normalizeDebtUpdateBody(
  body: Record<string, unknown>,
): ApiResult | NormalizedDebtUpdate {
  const working: Record<string, unknown> = { ...body };

  for (const [alias, canonical] of Object.entries(DEBT_UPDATE_ALIASES)) {
    if (alias in working && canonical in working) {
      return validation(`Send either ${canonical} or ${alias}, not both.`, alias);
    }
    if (alias in working) {
      working[canonical] = working[alias];
      delete working[alias];
    }
  }

  let linkLineItemId: string | null = null;
  let unlinkLineItemId: string | null = null;

  if ('link_line_item_id' in working) {
    const value = working.link_line_item_id;
    delete working.link_line_item_id;
    if (value === null || value === '') {
      return validation('link_line_item_id must be a line item UUID.', 'link_line_item_id');
    }
    if (typeof value !== 'string' || !isUuid(value)) {
      return validation('link_line_item_id must be a line item UUID.', 'link_line_item_id');
    }
    linkLineItemId = value;
  }

  if ('unlink_line_item_id' in working) {
    const value = working.unlink_line_item_id;
    delete working.unlink_line_item_id;
    if (value === null || value === '') {
      return validation('unlink_line_item_id must be a line item UUID.', 'unlink_line_item_id');
    }
    if (typeof value !== 'string' || !isUuid(value)) {
      return validation('unlink_line_item_id must be a line item UUID.', 'unlink_line_item_id');
    }
    unlinkLineItemId = value;
  }

  if (linkLineItemId && unlinkLineItemId) {
    return validation('Send link_line_item_id or unlink_line_item_id, not both.');
  }

  const extra = unknownField(working, [...DEBT_UPDATE_FIELDS]);
  if (extra) return validation(`Unknown field ${extra}.`, extra);

  const hasDebtField = DEBT_UPDATE_FIELDS.some((key) => key in body || key in working);
  const hasLink = Boolean(linkLineItemId || unlinkLineItemId);
  if (!hasDebtField && !hasLink) {
    return validation('Send at least one debt field or a link_line_item_id / unlink_line_item_id.');
  }

  return { debtBody: working, linkLineItemId, unlinkLineItemId };
}