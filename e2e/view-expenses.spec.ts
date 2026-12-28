import { expect, SAMPLE_EXPENSES, startApp, test, ViewExpensesScreen } from './fixtures';

test.describe('Viewing expenses', () => {
  test.beforeEach(async ({ page }) => {
    await startApp(page, { expenses: SAMPLE_EXPENSES, path: '/view-expenses' });
  });

  test('lists all expenses, newest first, grouped by month with totals', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    expect(await view.names()).toEqual(['Weekly groceries', 'Monthly train pass', 'Car service', 'Christmas dinner']);

    const months = page.locator('ion-item-divider.month-divider');
    await expect(months).toHaveCount(2);
    await expect(months.nth(0)).toContainText('January 2026');
    await expect(months.nth(0)).toContainText('233.3 €');
    await expect(months.nth(1)).toContainText('December 2025');
    await expect(months.nth(1)).toContainText('85.5 €');

    await expect(view.footer).toContainText('Total Expenses: 318.8 €');
  });

  test('sorts by date and by amount, and remembers the choice', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.choose('Sort by', 'Oldest first');
    expect(await view.names()).toEqual(['Christmas dinner', 'Car service', 'Monthly train pass', 'Weekly groceries']);

    await view.choose('Sort by', 'Amount: high to low');
    expect(await view.names()).toEqual(['Car service', 'Christmas dinner', 'Weekly groceries', 'Monthly train pass']);
    // Amount sorts show one flat list, without month headers.
    await expect(page.locator('ion-item-divider.month-divider')).toHaveCount(0);

    await view.choose('Sort by', 'Amount: low to high');
    expect(await view.names()).toEqual(['Monthly train pass', 'Weekly groceries', 'Christmas dinner', 'Car service']);

    await page.reload();
    expect(await view.names()).toEqual(['Monthly train pass', 'Weekly groceries', 'Christmas dinner', 'Car service']);
  });

  test('searches by name and shows the filtered total', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.search.fill('train');

    await expect(view.items).toHaveCount(1);
    await expect(view.item('Monthly train pass')).toBeVisible();
    await expect(view.footer).toContainText('Filtered total: 49 €');
    await expect(view.footer).toContainText('of 318.8 € in total');
  });

  test('filters by category', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.choose('Category', 'Food');

    expect(await view.names()).toEqual(['Weekly groceries', 'Christmas dinner']);
    await expect(view.footer).toContainText('Filtered total: 149.8 €');

    await view.choose('Category', 'All categories');
    await expect(view.items).toHaveCount(4);
    await expect(view.footer).toContainText('Total Expenses: 318.8 €');
  });

  test('shows a message when nothing matches, and clears the filters', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.search.fill('holiday');

    await expect(view.items).toHaveCount(0);
    await expect(page.getByText('No expenses match your search.')).toBeVisible();

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(view.items).toHaveCount(4);
    await expect(view.search).toHaveValue('');
  });

  test('goes back to the Add Expense screen', async ({ page }) => {
    await page.getByRole('button', { name: 'Add New Expense' }).click();
    await expect(page).toHaveURL(/\/add-expense$/);
    await expect(page.getByRole('heading', { name: 'Add Expense' })).toBeVisible();
  });
});

test('shows an empty list and a zero total when nothing is saved', async ({ page }) => {
  await startApp(page, { path: '/view-expenses' });
  const view = new ViewExpensesScreen(page);

  await expect(view.items).toHaveCount(0);
  await expect(view.footer).toContainText('Total Expenses: 0 €');
  // Search, filter and sort only appear once there is something to sort.
  await expect(page.locator('ion-searchbar')).toHaveCount(0);
});
