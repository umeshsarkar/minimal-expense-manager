import { AddExpenseScreen, expect, startApp, test, ViewExpensesScreen } from './fixtures';

test.describe('Adding an expense', () => {
  test('opens on the Add Expense screen with today\'s date filled in', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);

    await expect(page).toHaveURL(/\/add-expense$/);
    await expect(page.getByRole('heading', { name: 'Add Expense' })).toBeVisible();
    await expect(add.date).toHaveValue('15.1.2026');
  });

  test('saves a new expense and shows it in the list', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);

    await add.addExpense({ name: 'Running shoes', category: 'Transport', amount: '79.90' });

    // The form is cleared for the next expense.
    await expect(add.name).toHaveValue('');
    await expect(add.date).toHaveValue('15.1.2026');

    await add.viewButton.click();
    const view = new ViewExpensesScreen(page);
    await expect(view.items).toHaveCount(1);
    await expect(view.item('Running shoes')).toContainText('79.9 €');
    await expect(view.item('Running shoes')).toContainText('Transport | 15.1.2026');
    await expect(view.footer).toContainText('Total Expenses: 79.9 €');
  });

  test('uses "Uncategorised" when no category is chosen', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);

    await add.addExpense({ name: 'Mystery purchase', amount: '5' });
    await add.viewButton.click();

    await expect(new ViewExpensesScreen(page).item('Mystery purchase')).toContainText('Uncategorised');
  });

  test('uses the date picked in the calendar', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);

    await add.date.click();
    const calendar = page.locator('ion-modal ion-datetime');
    await calendar.getByRole('button', { name: /January 8/ }).click();
    await expect(calendar).toBeHidden();
    await expect(add.date).toHaveValue('8.1.2026');

    await add.addExpense({ name: 'Cinema', amount: '12' });
    await add.viewButton.click();
    await expect(new ViewExpensesScreen(page).item('Cinema')).toContainText('8.1.2026');
  });

  test('refuses an expense without a name', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);
    const message = page.waitForEvent('dialog').then(async dialog => {
      const text = dialog.message();
      await dialog.accept();
      return text;
    });

    await add.amount.fill('10');
    await add.addButton.click();

    expect(await message).toBe('Please fill in all fields with valid data');
    await add.viewButton.click();
    await expect(new ViewExpensesScreen(page).items).toHaveCount(0);
  });

  test('refuses an amount of zero', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);
    page.once('dialog', dialog => dialog.accept());
    const dialogShown = page.waitForEvent('dialog');

    await add.name.fill('Free sample');
    await add.amount.fill('0');
    await add.addButton.click();

    await dialogShown;
    await add.viewButton.click();
    await expect(new ViewExpensesScreen(page).items).toHaveCount(0);
  });

  test('keeps saved expenses after the app is reopened', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);
    await add.addExpense({ name: 'Coffee beans', category: 'Food', amount: '14.5' });

    await page.reload();
    await page.goto('/view-expenses');

    await expect(new ViewExpensesScreen(page).item('Coffee beans')).toContainText('14.5 €');
  });
});
