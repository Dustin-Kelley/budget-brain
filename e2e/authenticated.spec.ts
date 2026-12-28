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
    await page.goto('/plan');
    await expect(page.getByTestId('budget-meter')).toBeVisible();

    await page.getByRole('button', { name: 'Add New Income Source' }).click();
    await page.getByPlaceholder('e.g., Salary, Contract Work, etc.').fill('E2E Paycheck');
    await page.getByPlaceholder('0.00').fill('2500');
    await page.getByRole('button', { name: 'Save Income' }).click();

    await expect(page.getByText('E2E Paycheck')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('budget-meter')).toContainText('$2,500.00');
    await expect(page.getByText(/\$0\.00 of \$2,500\.00 assigned/)).toBeVisible();
  });

  test('transactions page loads', async ({ page }) => {
    await page.goto('/transactions');
    await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
  });
});