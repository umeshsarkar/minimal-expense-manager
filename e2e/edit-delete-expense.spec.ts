import { expect, SAMPLE_EXPENSES, startApp, test, ViewExpensesScreen } from './fixtures';

test.describe('Editing an expense', () => {
  test.beforeEach(async ({ page }) => {
    await startApp(page, { expenses: SAMPLE_EXPENSES, path: '/view-expenses' });
  });

  test('changes the name, category, amount and date', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.item('Car service').click();
    const modal = page.locator('app-edit-expense-modal');
    await expect(modal.getByText('Edit Expense')).toBeVisible();
    await expect(modal.getByLabel('Expense name')).toHaveValue('Car service');

    await modal.getByLabel('Expense name').fill('Car service and tyres');
    await modal.getByLabel('Amount (€)').fill('180');
    await modal.locator('ion-select').click();
    const alert = page.locator('ion-alert');
    await alert.getByRole('radio', { name: 'Transport' }).click();
    await alert.getByRole('button', { name: 'OK' }).click();
    await modal.locator('ion-datetime').getByRole('button', { name: /January 14/ }).click();
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(modal).toHaveCount(0);

    const edited = view.item('Car service and tyres');
    await expect(edited).toContainText('180 €');
    await expect(edited).toContainText('Transport | 14.1.2026');
    // Moved to the top: it is now the newest expense.
    expect((await view.names())[0]).toBe('Car service and tyres');
    await expect(view.footer).toContainText('Total Expenses: 378.8 €');

    await page.reload();
    await expect(view.item('Car service and tyres')).toContainText('180 €');
  });

  test('cancel leaves the expense unchanged', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.item('Car service').click();
    const modal = page.locator('app-edit-expense-modal');
    await modal.getByLabel('Amount (€)').fill('999');
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toHaveCount(0);

    await expect(view.item('Car service')).toContainText('120 €');
    await expect(view.footer).toContainText('Total Expenses: 318.8 €');
  });

  test('refuses an empty name or an amount of zero', async ({ page }) => {
    const view = new ViewExpensesScreen(page);
    await view.item('Car service').click();
    const modal = page.locator('app-edit-expense-modal');
    const save = modal.getByRole('button', { name: 'Save' });
    const error = modal.getByRole('alert');

    await modal.getByLabel('Expense name').fill('');
    await save.click();
    await expect(error).toHaveText('Please enter a name, a date and an amount greater than 0.');

    await modal.getByLabel('Expense name').fill('Car service');
    await modal.getByLabel('Amount (€)').fill('0');
    await save.click();
    await expect(error).toBeVisible();
    await expect(modal).toBeVisible();
  });
});

test.describe('Deleting an expense', () => {
  test.beforeEach(async ({ page }) => {
    await startApp(page, { expenses: SAMPLE_EXPENSES, path: '/view-expenses' });
  });

  test('asks for confirmation, then removes it', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.delete('Car service');
    const alert = page.locator('ion-alert');
    await expect(alert).toContainText('Are you sure you want to delete the expense name "Car service"');
    await alert.getByRole('button', { name: 'Delete' }).click();

    await expect(view.item('Car service')).toHaveCount(0);
    await expect(view.items).toHaveCount(3);
    await expect(view.footer).toContainText('Total Expenses: 198.8 €');
    // Deleting must not open the edit screen.
    await expect(page.locator('app-edit-expense-modal')).toHaveCount(0);

    await page.reload();
    await expect(view.items).toHaveCount(3);
  });

  test('cancel keeps the expense', async ({ page }) => {
    const view = new ViewExpensesScreen(page);

    await view.delete('Car service');
    await page.locator('ion-alert').getByRole('button', { name: 'Cancel' }).click();

    await expect(view.item('Car service')).toBeVisible();
    await expect(view.items).toHaveCount(4);
  });
});
