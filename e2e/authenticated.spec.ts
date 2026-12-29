import { randomUUID } from 'node:crypto';
import { format } from 'date-fns';
import { test, expect } from '@playwright/test';

import { clearE2eIncomeForMonth } from './helpers/plan-db';

test.describe('signed-in flows', () => {
  test('budget page shows the current month', async ({ page }) => {
    const monthLabel = format(new Date(), 'MMMM yyyy');
    await page.goto('/plan');
    await expect(page.getByRole('heading', { name: 'Budget', exact: true })).toBeVisible();
    await expect(page.getByTestId('budget-meter')).toBeVisible();
    await expect(
      page.getByRole('button', {
        name: new RegExp(`Budget month, .*${monthLabel}`),
      }),
    ).toBeVisible();
  });

  test('budget view segment switches amount mode', async ({ page }) => {
    await page.goto('/plan');
    await expect(page.getByTestId('budget-meter')).toBeVisible();
    const segment = page.getByTestId('budget-view-segment');
    await expect(segment).toBeVisible();
    await expect(
      segment.getByRole('button', { name: 'Planned', pressed: true }),
    ).toBeVisible();
    await segment.getByRole('button', { name: 'Spent' }).click();
    await expect(
      segment.getByRole('button', { name: 'Spent', pressed: true }),
    ).toBeVisible();
    await segment.getByRole('button', { name: 'Remaining' }).click();
    await expect(
      segment.getByRole('button', { name: 'Remaining', pressed: true }),
    ).toBeVisible();
  });

  test('adds income and updates totals', async ({ page }) => {
    const incomeName = `E2E Paycheck ${randomUUID().slice(0, 8)}`;
    const incomeAmount = '2500';
    const e2eMonth = 'January-2099';

    await clearE2eIncomeForMonth(1, 2099);

    await page.goto(`/plan?month=${e2eMonth}`);
    await expect(page.getByTestId('budget-meter')).toBeVisible();

    await page.getByRole('textbox', { name: 'New income name' }).fill(incomeName);
    await page.getByRole('textbox', { name: 'New income amount' }).fill(incomeAmount);
    await page.getByRole('button', { name: 'Add income' }).click();

    const incomeRow = page.getByRole('listitem').filter({ hasText: incomeName });
    await expect(incomeRow).toBeVisible({ timeout: 20_000 });
    await expect(incomeRow.getByText('$2,500.00')).toBeVisible();
  });

  test('transactions page loads', async ({ page }) => {
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
  });
});