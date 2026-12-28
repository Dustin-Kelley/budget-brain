export type ActivityEntityType =
  | 'transaction'
  | 'ledger_transaction'
  | 'line_item'
  | 'category'
  | 'income'
  | 'import_batch';
export type ActivityAction = 'create' | 'update' | 'delete';
export type ActivityActorType = 'user' | 'agent';

export type ActivityRow = {
  id: string;
  household_id: string;
  created_at: string;
  actor_type: ActivityActorType;
  actor_user_id: string | null;
  actor_api_key_id: string | null;
  actor_api_key_label: string | null;
  action: ActivityAction;
  entity_type: ActivityEntityType;
  entity_id: string;
  month_param: string | null;
  summary: string;
  before_snapshot: Record<string, unknown> | null;
  after_snapshot: Record<string, unknown> | null;
  entity_updated_at: string | null;
  reversible: boolean;
  reverted_at: string | null;
  revert_error: string | null;
};