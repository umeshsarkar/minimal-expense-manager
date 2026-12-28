import { AddExpenseScreen, expect, startApp, test, ViewExpensesScreen } from './fixtures';

test.describe('Managing categories', () => {
  test('adds a new category that can then be chosen for an expense', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);

    await page.locator('ion-icon[name="create-outline"]').click();
    const modal = page.locator('ion-modal app-store-names-modal');
    await expect(modal.getByText('Add/Remove Category')).toBeVisible();

    await modal.locator('input[placeholder="Add new store name"]').fill('Pets');
    await modal.locator('ion-icon[name="add-circle-outline"]').click();
    await expect(modal.locator('ion-item', { hasText: 'Pets' })).toBeVisible();

    await modal.locator('ion-button', { has: page.locator('ion-icon[name="close-outline"]') }).click();
    await expect(modal).toHaveCount(0);

    await add.addExpense({ name: 'Dog food', category: 'Pets', amount: '30' });
    await add.viewButton.click();
    await expect(new ViewExpensesScreen(page).item('Dog food')).toContainText('Pets');
  });

  test('refuses an empty or duplicate category', async ({ page }) => {
    await startApp(page);
    await page.locator('ion-icon[name="create-outline"]').click();
    const modal = page.locator('ion-modal app-store-names-modal');
    const addIcon = modal.locator('ion-icon[name="add-circle-outline"]');
    const error = modal.getByText('Category name exists or is empty.');

    await addIcon.click();
    await expect(error).toBeVisible();

    await modal.locator('input[placeholder="Add new store name"]').fill('Food');
    await addIcon.click();
    await expect(error).toBeVisible();
    await expect(modal.locator('ion-item', { hasText: /^\s*Food\s*$/ })).toHaveCount(1);
  });

  test('removes a category from the list', async ({ page }) => {
    await startApp(page);
    const add = new AddExpenseScreen(page);

    await page.locator('ion-icon[name="create-outline"]').click();
    const modal = page.locator('ion-modal app-store-names-modal');
    const internet = modal.locator('ion-item', { hasText: 'Internet' });
    await internet.locator('ion-icon[name="trash-outline"]').click();
    await expect(internet).toHaveCount(0);

    // Still gone after reopening the app.
    await page.reload();
    await add.category.click();
    const alert = page.locator('ion-alert');
    await expect(alert.getByRole('radio', { name: 'Food' })).toBeVisible();
    await expect(alert.getByRole('radio', { name: 'Internet' })).toHaveCount(0);
  });
});
