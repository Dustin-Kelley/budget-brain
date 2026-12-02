# Transactions page

The Transactions screen is the register for the budget month selected in the header. It is the same month the Budget page uses. A transaction belongs to that month because it was filed there (`household`, `year`, `month`), not because its date falls inside the calendar month. A November 30 paycheck can live in December's budget, and December's screen shows it.

This is a zero-based budgeting register in the spirit of EveryDollar, YNAB, and Monarch: see what came in, what went out, what is still unassigned, and give every row a job without leaving the list.

## Goals

- Show every transaction filed in the selected budget month.
- Summarize that month's activity: income received, spent, what's left, and how many transactions.
- Make unassigned money obvious, and assign it in one step.
- Find a row by payee, note, or amount, and narrow by category, line item, account, and income versus expense.
- Keep the account and unassigned links that already exist (`account`, `track=open`).
- Edits feel instant, and a failed save puts the row back.

## What the user sees

The header month stepper is the only month control. This page does not add a second one.

**Title.** "Transactions", with one line: "Everything filed in {Month Year}." When an account filter is on, the line names that account.

**Summary card.** Four figures from the transactions filed in this month. An account filter narrows the figures to that account, so they match the account you opened. Search, category, line item, income versus expense, and the unassigned filter do not change these figures. They only change the list.

| Figure | Meaning |
|---|---|
| Received | Sum of income transactions. This is money recorded, not the planned income on the Budget page. |
| Spent | Sum of expense transactions. Same spent total the Budget page uses when no account filter is on. |
| Left | Received minus spent. Neutral text, with a minus sign when spent is ahead. This is activity left, not "left to budget", so it is not green or red. |
| Transactions | How many rows are in that set. |

Under the figures, a full-width control shows how many rows still have no budget item, and the unassigned expense total when there is one. "3 unassigned · $84.20". Tap it to show those rows. Tap again to clear that filter. When nothing is unassigned, the line reads "Everything is assigned" and does not navigate.

When any visible row is dated outside the budget month, one sentence says so: those dates stay because the transaction was filed in this month.

**Search.** One field: "Search payee, note, or amount". The stored text is the description ("Merchant or note" on the add form). There is no separate notes column. Search matches that text and the amount ("42", "42.10", "$42.10").

**Filters.**

- Unassigned, Income, and Expense are chips. Press again to turn one off. Income and Expense replace each other.
- Category or line item, in one menu grouped by category. "All in {category}" or a single line item.
- Account, when accounts are linked to the budget. Same `account` param the Accounts page already links to. Hidden when accounts are not linked, and that param is ignored, matching today.
- Sort: Newest, Oldest, Amount (largest first). Newest is the default and shows no extra chip.

Active choices that live in a menu (category, line item, account, sort, search) also appear as chips with a remove control. A Clear action resets search, filters, and sort back to newest. The month stays.

**The list.** A rounded card.

- Newest and Oldest group rows by the transaction's own date, with a sticky date header. Undated rows sit in "No date", always last. A date outside the budget month includes the year so it is obvious.
- Amount sort is one list, largest first. Each row shows its date instead of a group header.
- Same-day order follows when the transaction was added.

Each row:

- Payee. The description, or "Transaction" when it is blank.
- Category › line item, with that category's color as a small dot. Then the account name when there is one.
- Unassigned badge when there is no line item, plus Assign.
- Amount on the right. Income is `+$1,200.00`. Expense is `−$42.10`. Both use the normal text color. Green and red stay reserved for under and over budget.

**Add.** The existing add button opens the existing transaction form, filed into this budget month.

## Interactions

- Tap a row to edit it in the existing transaction form (dialog on desktop, sheet on a phone).
- Assign on an unassigned row opens the budget items: a sheet on a phone, a popover on desktop. Choosing an item saves immediately.
- The row menu has Edit and Delete. A left swipe on a touch screen reveals Delete. Both ask in the shared confirm dialog before anything is removed.
- The add button uses the existing form.

Saving, assigning, and deleting use the same instant-update behavior as the Budget page:

- The row changes on screen before the save finishes.
- A failed save puts that row back and shows the error. Later edits on other rows stay.
- A new row uses a temporary id until the save returns a real one.
- Submitting twice does not create two rows.
- A new or edited row that does not match the active filters stays out of the list. It is still part of the month, so clearing the filter shows it without a reload. The summary updates either way, because it follows the month (and the account, when that filter is on), not the search.

Filter and search changes update the address bar so a refresh or a shared link keeps them. They do not reload the month. The Accounts page link `/transactions?account={id}` and `track=open` still open the same filtered register.

| Param | Role |
|---|---|
| `month` | Budget month, shared with the header stepper. `December-2026`. |
| `account` | Account id. Ignored when accounts are not linked. |
| `track=open` | Unassigned only. |
| `q` | Search text. |
| `kind` | `income` or `expense`. |
| `group` | Category id. "All in this category." |
| `item` | Line item id. Narrower than the category. |
| `sort` | `oldest` or `amount`. Absent means newest. |

An unknown category, line item, or sort value is ignored rather than showing a blank list. Account ids are applied strictly, including an id that is no longer in the active account list.

## Empty, loading, and error

**Loading.** The route skeleton mirrors the page: title, four summary tiles, a filter row, and two date groups of rows.

**No transactions.** "Nothing is filed in {Month} yet." With an account filter: "Nothing from {Account} is filed in {Month}." The add button is the way to record one.

**No matches.** The month has rows, but search or filters hide them. "No transactions match." Clear filters is on the empty state.

**Error.** When the month cannot be loaded, the same message the Budget page uses is shown, and the summary, filters, list, and add button are not presented as if the month were empty.

## Mobile and desktop

- Summary is two columns on a phone and four from the small breakpoint up. Targets are at least 44px tall on a phone.
- Search is full width. Chips and menus wrap.
- Assign is a bottom sheet on a phone and a popover on desktop. Edit and add already follow that split.
- Date headers stick just under the app header while the page scrolls.
- Swipe to delete is for touch. The row menu is always there, including with a mouse.
- The add button sits above the bottom nav on a phone.

## Data and performance

One load of the budget month. That load already reads income, categories, transactions, and accounts together, filtered by household, year, and month, using the existing `(household_id, year, month, date)` index. Category name, line item name, color, and account name come from that payload. Nothing queries per row, and nothing filters with `posted_at` or "date is inside this calendar month."

Search, filters, and sort run on that month's rows in the browser.

## Out of scope

- A separate notes column. Search covers the description. No migration.
- Category color picking and Settings themes.
- The ledger screen that filters by posted date.
- Editing the Budget page's planned income from here.

## Acceptance

- December's register includes a transaction dated November 30 when that row's budget month is December, and it does not include a December-dated row that was filed in November.
- Received, Spent, and the transaction count match the rows filed in the month. Left is received minus spent, in neutral text.
- Tapping the unassigned summary shows only unassigned rows. Assigning one removes it from that view immediately, and the month summary still includes it as an assigned expense.
- An account link from Accounts still filters to that account. `track=open` still means unassigned.
- Adding a row that does not match the current filters does not show it in the list. Clearing the filters shows it.
- A failed save restores the previous row.
- Phone and desktop both show the summary, a sticky date group, an unassigned row with Assign, and the empty-filter state.
