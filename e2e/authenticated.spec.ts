import { randomUUID } from 'node:crypto';
import { format } from 'date-fns';
import { test, expect } from '@playwright/test';

test.describe('signed-in flows', () => {
  test('budget page shows the current month', async ({ page }) => {
    const monthLabel = format(new Date(), 'MMMM yyyy');
    await page.goto('/plan');
    await expect(page.getByRole('heading', { name: 'Budget', exact: true })).toBeVisible();
    await expect(page.getByText(new RegExp(`Plan ${monthLabel}`))).toBeVisible();
    await expect(page.getByTestId('budget-meter')).toBeVisible();
  });

  test('adds income and updates totals', async ({ page }) => {
    const incomeName = `E2E Paycheck ${randomUUID().slice(0, 8)}`;
    const incomeAmount = '2500';

    await page.goto('/plan');
    await expect(page.getByTestId('budget-meter')).toBeVisible();

    await page.getByRole('button', { name: 'Add New Income Source' }).click();
    await page.getByPlaceholder('e.g., Salary, Contract Work, etc.').fill(incomeName);
    await page.getByPlaceholder('0.00').fill(incomeAmount);
    await page.getByRole('button', { name: 'Save Income' }).click();

    const incomeRow = page.getByRole('listitem').filter({ hasText: incomeName });
    await expect(incomeRow).toBeVisible({ timeout: 20_000 });
    await expect(incomeRow.getByText('$2,500.00')).toBeVisible();
  });

  test('transactions page loads', async ({ page }) => {
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
  });
});