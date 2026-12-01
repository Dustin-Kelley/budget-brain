-- Household-month lookups for the budget planner, plus join keys those
-- reads follow. Safe to run more than once.
--
-- getBudgetMonth (and the older month summaries) filter income and
-- transactions with household_id, year, and month. Income is ordered by
-- created_at. Transactions are ordered by date descending.
-- Categories already have categories_household_month_sort_idx.
-- transactions.account_id already has transactions_account_id_idx.

create index if not exists income_household_year_month_idx
  on public.income (household_id, year, month, created_at);

create index if not exists transactions_household_year_month_idx
  on public.transactions (household_id, year, month, date desc);

-- Embeds and deletes follow transactions.line_item_id to line_items.
-- Uncategorized rows leave this null, so they stay out of the index.
create index if not exists transactions_line_item_id_idx
  on public.transactions (line_item_id)
  where line_item_id is not null;

-- A month's groups load their line items with line_items.category_id.
create index if not exists line_items_category_id_idx
  on public.line_items (category_id);
